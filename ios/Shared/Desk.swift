import Foundation

/// What the widgets know. The game sends it, and it lives in a folder both the app and the widgets can open.
struct Desk: Codable {
    struct Row: Codable, Hashable { var s: String, k: String, n: String }
    struct Idea: Codable { var day: Int?, term: String, meaning: String, skill: String? }
    struct Card: Codable { var key: String, skill: String, q: String, opts: [String], a: Int, why: String }
    struct Position: Codable { var s: String, q: Double, avg: Double, rate: Double }
    struct Account: Codable { var name: String, sign: String, start: Double, cash: Double, pos: [Position], curve: [Double] }
    var day: String?, goal: Double?, xp: Double?, streak: Int?, due: Int?
    var deck: [Card], ideas: [Idea], watch: [Row], account: Account?
}

struct Quote: Codable { var symbol: String, price: Double, prevClose: Double, changePct: Double, currency: String, spark: [Double]? }
struct Prices: Codable { var at: Date, quotes: [String: Quote] }
struct Quiz: Codable { var at = 0, pick = -1, day = "", right = 0, asked = 0 }
struct Heard: Codable { var key: String, right: Bool }

enum Shelf {
    static let group = "group.app.capestreet"
    private static let folder = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) ?? URL.documentsDirectory
    static var face: URL { folder.appending(path: "hero.png") }
    static func read<T: Decodable>(_ type: T.Type, _ name: String) -> T? { (try? Data(contentsOf: folder.appending(path: name))).flatMap { try? JSONDecoder().decode(type, from: $0) } }
    static func write(_ value: some Encodable, _ name: String) { try? JSONEncoder().encode(value).write(to: folder.appending(path: name), options: .atomic) }

    static var starter: Desk? { Bundle.main.url(forResource: "starter", withExtension: "json").flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode(Desk.self, from: $0) } }
    static var desk: Desk? { read(Desk.self, "desk.json") ?? starter }
    static var met: Bool { read(Desk.self, "desk.json") != nil }
    static func save(desk data: Data) {
        guard let next = try? JSONDecoder().decode(Desk.self, from: data) else { return }
        if read(Desk.self, "desk.json")?.deck.map(\.key) != next.deck.map(\.key) { var q = quiz; q.at = 0; q.pick = -1; write(q, "quiz.json") }
        try? data.write(to: folder.appending(path: "desk.json"), options: .atomic)
    }

    /// Today in this phone's own calendar, written the way the game writes it.
    static var today: String { let p = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: .now); return String(format: "%04d-%02d-%02d", p.year ?? 0, p.month ?? 0, p.day ?? 0) }

    static var quiz: Quiz { read(Quiz.self, "quiz.json") ?? Quiz() }
    static var card: Desk.Card? { guard let d = desk?.deck, !d.isEmpty else { return nil }; return d[quiz.at % d.count] }
    static func answer(_ i: Int) {
        var q = quiz
        guard q.pick < 0, let c = card else { return }
        if q.day != today { q.day = today; q.right = 0; q.asked = 0 }
        q.pick = i; q.asked += 1; if i == c.a { q.right += 1 }
        write(q, "quiz.json"); write((read([Heard].self, "answers.json") ?? []) + [Heard(key: c.key, right: i == c.a)], "answers.json")
    }
    static func next() { var q = quiz; q.at += 1; q.pick = -1; write(q, "quiz.json") }
    static var answers: [Heard] { read([Heard].self, "answers.json") ?? [] }
    static func told() { try? FileManager.default.removeItem(at: folder.appending(path: "answers.json")) }

    /// Fresh prices, or the last ones if there's no connection.
    static func prices() async -> Prices? {
        let old = read(Prices.self, "prices.json")
        guard let d = desk else { return old }
        let want = Set(d.watch.map(\.s) + (d.account?.pos.map(\.s) ?? [])).sorted().prefix(60)
        guard !want.isEmpty else { return old }
        var parts = URLComponents(string: "https://capestreet.vercel.app/api/quotes")!
        parts.queryItems = [URLQueryItem(name: "symbols", value: want.joined(separator: ","))]
        struct Reply: Decodable { var quotes: [Quote] }
        guard let url = parts.url, let (data, _) = try? await URLSession.shared.data(for: URLRequest(url: url, timeoutInterval: 12)), let reply = try? JSONDecoder().decode(Reply.self, from: data), !reply.quotes.isEmpty else { return old }
        let fresh = Prices(at: .now, quotes: (old?.quotes ?? [:]).merging(reply.quotes.map { ($0.symbol, $0) }) { _, new in new })
        write(fresh, "prices.json")
        return fresh
    }
}

enum Money {
    private static let signs = ["INR": "₹", "USD": "$", "EUR": "€", "GBP": "£", "JPY": "¥", "KRW": "₩", "HKD": "HK$", "SGD": "S$"]
    static func text(_ n: Double, _ sign: String, _ digits: Int = 2) -> String { (n < 0 ? "−" : "") + sign + abs(n).formatted(.number.precision(.fractionLength(digits)).locale(Locale(identifier: sign == "₹" ? "en_IN" : "en_US"))) }
    static func price(_ q: Quote) -> String {
        if q.symbol.hasPrefix("^") { return text(q.price, "", q.price >= 10_000 ? 0 : 2) }
        if q.currency == "GBp" { return text(q.price / 100, "£") }
        return text(q.price, signs[q.currency] ?? q.currency + " ", q.price >= 10_000 ? 0 : q.price < 1 ? 4 : 2)
    }
    static func percent(_ n: Double) -> String { (abs(n) < 0.005 ? "" : n < 0 ? "−" : "+") + String(format: "%.2f%%", abs(n)) }
}
