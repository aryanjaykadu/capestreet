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
    static func read<T: Decodable>(_ type: T.Type, _ name: String) -> T? {
        guard let data = try? Data(contentsOf: folder.appending(path: name)) else { return nil }
        return try? JSONDecoder().decode(type, from: data)
    }
    static func write(_ value: some Encodable, _ name: String) { try? JSONEncoder().encode(value).write(to: folder.appending(path: name), options: .atomic) }

    static var starter: Desk? {
        guard let url = Bundle.main.url(forResource: "starter", withExtension: "json"), let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(Desk.self, from: data)
    }
    static var desk: Desk? { read(Desk.self, "desk.json") ?? starter }
    static var met: Bool { read(Desk.self, "desk.json") != nil }
    static func save(desk data: Data) {
        guard let next = try? JSONDecoder().decode(Desk.self, from: data) else { return }
        let before: [String] = read(Desk.self, "desk.json")?.deck.map { $0.key } ?? []
        if before != next.deck.map({ $0.key }) { var q = quiz; q.at = 0; q.pick = -1; write(q, "quiz.json") }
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
        write(q, "quiz.json")
        var all = answers
        all.append(Heard(key: c.key, right: i == c.a))
        write(all, "answers.json")
    }
    static func next() { var q = quiz; q.at += 1; q.pick = -1; write(q, "quiz.json") }
    static var answers: [Heard] { read([Heard].self, "answers.json") ?? [] }
    static func told() { try? FileManager.default.removeItem(at: folder.appending(path: "answers.json")) }

    /// Fresh prices, or the last ones if there's no connection.
    static func prices() async -> Prices? {
        let old = read(Prices.self, "prices.json")
        guard let d = desk else { return old }
        let held: [String] = d.account?.pos.map { $0.s } ?? []
        let every: Set<String> = Set(d.watch.map { $0.s } + held)
        let want: [String] = Array(every.sorted().prefix(60))
        guard !want.isEmpty else { return old }
        var parts = URLComponents(string: "https://capestreet.vercel.app/api/quotes")!
        parts.queryItems = [URLQueryItem(name: "symbols", value: want.joined(separator: ","))]
        struct Reply: Decodable { var quotes: [Quote] }
        guard let url = parts.url, let answer = try? await URLSession.shared.data(for: URLRequest(url: url, timeoutInterval: 12)) else { return old }
        guard let reply = try? JSONDecoder().decode(Reply.self, from: answer.0), !reply.quotes.isEmpty else { return old }
        var all: [String: Quote] = old?.quotes ?? [:]
        for q in reply.quotes { all[q.symbol] = q }
        let fresh = Prices(at: Date.now, quotes: all)
        write(fresh, "prices.json")
        return fresh
    }
}

enum Money {
    private static let signs = ["INR": "₹", "USD": "$", "EUR": "€", "GBP": "£", "JPY": "¥", "KRW": "₩", "HKD": "HK$", "SGD": "S$"]
    static func text(_ n: Double, _ sign: String, _ digits: Int = 2) -> String {
        let shape = NumberFormatter()
        shape.locale = Locale(identifier: sign == "₹" ? "en_IN" : "en_US")
        shape.numberStyle = .decimal
        shape.minimumFractionDigits = digits
        shape.maximumFractionDigits = digits
        let minus = n < 0 ? "−" : ""
        let number = shape.string(from: NSNumber(value: abs(n))) ?? "\(abs(n))"
        return minus + sign + number
    }
    static func price(_ q: Quote) -> String {
        if q.symbol.hasPrefix("^") { return text(q.price, "", q.price >= 10_000 ? 0 : 2) }
        if q.currency == "GBp" { return text(q.price / 100, "£") }
        let sign: String = signs[q.currency] ?? (q.currency + " ")
        let digits: Int = q.price >= 10_000 ? 0 : (q.price < 1 ? 4 : 2)
        return text(q.price, sign, digits)
    }
    static func percent(_ n: Double) -> String {
        let mark: String = abs(n) < 0.005 ? "" : (n < 0 ? "−" : "+")
        return mark + String(format: "%.2f%%", abs(n))
    }
}
