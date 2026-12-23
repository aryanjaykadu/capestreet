import AppIntents
import SwiftUI
import WidgetKit

private extension Color {
    static let ink = Color(red: 0.09, green: 0.07, blue: 0.17), sun = Color(red: 1, green: 0.82, blue: 0.25), amber = Color(red: 1, green: 0.65, blue: 0.12)
    static let up = Color(red: 0.05, green: 0.55, blue: 0.32), down = Color(red: 0.8, green: 0.18, blue: 0.26)
}
private func tone(_ n: Double) -> Color { abs(n) < 0.005 ? .secondary : n > 0 ? .up : .down }
private func link(_ at: String) -> URL { URL(string: "capestreet://" + (at.addingPercentEncoding(withAllowedCharacters: .alphanumerics.union(CharacterSet(charactersIn: "=.-"))) ?? "learn"))! }

struct Moment: TimelineEntry { let date: Date, desk: Desk?, prices: Prices? }
/// Prices every fifteen minutes. iOS decides the exact moment.
struct Live: TimelineProvider {
    func placeholder(in context: Context) -> Moment { Moment(date: .now, desk: Shelf.starter, prices: nil) }
    func getSnapshot(in context: Context, completion: @escaping (Moment) -> Void) { Task { completion(Moment(date: .now, desk: Shelf.desk, prices: await Shelf.prices())) } }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Moment>) -> Void) { Task { completion(Timeline(entries: [Moment(date: .now, desk: Shelf.desk, prices: await Shelf.prices())], policy: .after(.now.addingTimeInterval(900)))) } }
}
/// Widgets without prices change at midnight, or when the game says so.
struct Daily: TimelineProvider {
    func placeholder(in context: Context) -> Moment { Moment(date: .now, desk: Shelf.starter, prices: nil) }
    func getSnapshot(in context: Context, completion: @escaping (Moment) -> Void) { completion(Moment(date: .now, desk: Shelf.desk, prices: nil)) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Moment>) -> Void) {
        let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: .now)) ?? .now.addingTimeInterval(86_400)
        completion(Timeline(entries: [Moment(date: .now, desk: Shelf.desk, prices: nil)], policy: .after(tomorrow)))
    }
}

struct Spark: Shape {
    let points: [Double]
    var closed = false
    func path(in r: CGRect) -> Path {
        guard points.count > 1, let lo = points.min(), let hi = points.max() else { return Path() }
        let span = hi > lo ? hi - lo : 1
        var p = Path()
        for (i, v) in points.enumerated() { let at = CGPoint(x: r.minX + r.width * CGFloat(i) / CGFloat(points.count - 1), y: r.maxY - r.height * CGFloat((v - lo) / span)); if i == 0 { p.move(to: at) } else { p.addLine(to: at) } }
        if closed { p.addLine(to: CGPoint(x: r.maxX, y: r.maxY)); p.addLine(to: CGPoint(x: r.minX, y: r.maxY)); p.closeSubpath() }
        return p
    }
}

struct MarketsView: View {
    @Environment(\.widgetFamily) private var family
    let now: Moment
    var body: some View {
        let count = family == .systemLarge ? 7 : family == .accessoryRectangular ? 2 : 3
        let rows = (now.desk?.watch ?? []).compactMap { r in now.prices?.quotes[r.s].map { (r, $0) } }.prefix(count)
        VStack(alignment: .leading, spacing: family == .accessoryRectangular ? 2 : 8) {
            if family != .accessoryRectangular { HStack { Text("Prices").font(.headline.weight(.heavy)); Spacer(); if let at = now.prices?.at { Text(at, style: .time).font(.caption).foregroundStyle(.secondary) } } }
            if rows.isEmpty { Text("Getting today's prices…").font(.subheadline).foregroundStyle(.secondary) }
            ForEach(Array(rows), id: \.0.s) { r, q in
                Link(destination: link("stock=" + r.s)) {
                    HStack(spacing: 10) {
                        VStack(alignment: .leading, spacing: 0) { Text(r.k).font(.subheadline.weight(.bold)); if family == .systemLarge { Text(r.n).font(.caption).foregroundStyle(.secondary) } }.lineLimit(1)
                        Spacer(minLength: 0)
                        if family != .accessoryRectangular, family != .systemSmall, let s = q.spark { Spark(points: s).stroke(tone(q.changePct), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round)).frame(width: 64, height: 22) }
                        VStack(alignment: .trailing, spacing: 0) { Text(Money.price(q)).font(.subheadline.weight(.semibold).monospacedDigit()); Text(Money.percent(q.changePct)).font(.caption.monospacedDigit()).foregroundStyle(tone(q.changePct)) }
                    }
                }
                .accessibilityElement(children: .ignore).accessibilityLabel("\(r.n), \(Money.price(q)), \(q.changePct < 0 ? "down" : "up") \(Money.percent(abs(q.changePct)))")
            }
            if family != .accessoryRectangular { Spacer(minLength: 0) }
        }
        .containerBackground(.background, for: .widget)
    }
}

/// What an account is worth now, and what today did to it.
private func worth(_ a: Desk.Account, _ prices: Prices?) -> (total: Double, day: Double) {
    var total = a.cash, day = 0.0
    for p in a.pos {
        guard let q = prices?.quotes[p.s], p.rate > 0 else { total += p.q * p.avg; continue }
        total += p.q * q.price * p.rate
        day += p.q * (q.price - q.prevClose) * p.rate
    }
    return (total, day)
}

struct MoneyView: View {
    let now: Moment
    var body: some View {
        if let a = now.desk?.account {
            let sum = worth(a, now.prices), total = sum.total, day = sum.day, gain = total - a.start, shown = day == 0 ? gain : day
            let line = (shown > 0 ? "+" : "") + Money.text(shown, a.sign, abs(shown) >= 1000 ? 0 : 2) + (day == 0 ? " so far" : " today")
            VStack(alignment: .leading, spacing: 2) {
                Text(a.name).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                Text(Money.text(total, a.sign, total >= 100_000 ? 0 : 2)).font(.title2.weight(.heavy).monospacedDigit()).minimumScaleFactor(0.5).lineLimit(1)
                Text(line).font(.footnote.weight(.medium).monospacedDigit()).foregroundStyle(tone(shown)).lineLimit(1).minimumScaleFactor(0.7)
                ZStack { Spark(points: a.curve + [total], closed: true).fill(LinearGradient(colors: [tone(gain).opacity(0.32), .clear], startPoint: .top, endPoint: .bottom)); Spark(points: a.curve + [total]).stroke(tone(gain), style: StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round)) }.padding(.top, 6).accessibilityHidden(true)
            }
            .containerBackground(.background, for: .widget).widgetURL(link("trade"))
        } else { VStack(alignment: .leading) { Text("Practice money").font(.headline.weight(.heavy)); Text("Buy your first share with no risk").font(.subheadline).foregroundStyle(.secondary) }.containerBackground(.background, for: .widget).widgetURL(link("trade")) }
    }
}

struct TodayView: View {
    @Environment(\.widgetFamily) private var family
    let now: Moment
    var body: some View {
        let d = now.desk, due = d?.due ?? 0, streak = d?.streak ?? 0
        let xp: Double = d?.day == Shelf.today ? (d?.xp ?? 0) : 0, goal: Double = max(1, d?.goal ?? 30), done = xp >= goal
        let days: String = streak > 0 ? "\(streak) \(streak == 1 ? "day" : "days")" : "Day one"
        let line: String = !Shelf.met ? "Start with one lesson" : !done ? "\(Int(goal - xp)) XP to today's goal" : due > 0 ? "Goal done. \(due) to review" : "Goal done. See you tomorrow"
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 5) {
                Label(days, systemImage: "flame.fill").font(.title3.weight(.heavy)).minimumScaleFactor(0.7).lineLimit(1)
                Text(line).font(.footnote.weight(.medium))
                ProgressView(value: min(xp, goal), total: goal).tint(.ink)
                if family != .systemSmall { Link(destination: link(done ? "review" : "next")) { Text(done ? "Review" : "Play").font(.subheadline.weight(.heavy)).padding(.horizontal, 20).padding(.vertical, 8).background(.white.opacity(0.5), in: .capsule) } }
            }
            if family != .systemSmall, let face = UIImage(contentsOfFile: Shelf.face.path()) { Image(uiImage: face).resizable().scaledToFit().accessibilityHidden(true) }
        }
        .foregroundStyle(Color.ink).widgetURL(link(done ? "review" : "next"))
        .containerBackground(for: .widget) { LinearGradient(colors: [.sun, .amber], startPoint: .top, endPoint: .bottom) }
    }
}

struct Answer: AppIntent {
    static let title: LocalizedStringResource = "Answer the question"
    static let isDiscoverable = false
    @Parameter(title: "Choice") var choice: Int
    init() {}
    init(_ i: Int) { choice = i }
    func perform() async throws -> some IntentResult { Shelf.answer(choice); return .result() }
}
struct NextCard: AppIntent {
    static let title: LocalizedStringResource = "Next question"
    static let isDiscoverable = false
    func perform() async throws -> some IntentResult { Shelf.next(); return .result() }
}
struct QuizView: View {
    let now: Moment
    var body: some View {
        let q = Shelf.quiz
        if let c = Shelf.card {
            VStack(alignment: .leading, spacing: 6) {
                HStack { Text(c.skill).font(.caption).foregroundStyle(.secondary); Spacer(); if q.asked > 0, q.day == Shelf.today { Text("\(q.right) of \(q.asked) today").font(.caption.weight(.bold)).foregroundStyle(.tint) } }
                Text(c.q).font(.headline).minimumScaleFactor(0.7)
                if q.pick >= 0 { Text((q.pick == c.a ? "Right. " : "Not quite. ") + c.why).font(.footnote).foregroundStyle(.secondary).minimumScaleFactor(0.8) }
                Spacer(minLength: 0)
                ForEach(Array(c.opts.enumerated()), id: \.offset) { i, o in
                    if q.pick < 0 { Button(intent: Answer(i)) { Text(o).font(.subheadline.weight(.medium)).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 14).padding(.vertical, 9).background(.fill.tertiary, in: .rect(cornerRadius: 14)) }.buttonStyle(.plain) }
                    else if i == c.a || i == q.pick { Text(o).font(.subheadline.weight(.medium)).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 14).padding(.vertical, 9).background((i == c.a ? Color.up : Color.down).opacity(0.22), in: .rect(cornerRadius: 14)) }
                }
                if q.pick >= 0 { Button(intent: NextCard()) { Text("Next").font(.subheadline.weight(.heavy)).frame(maxWidth: .infinity).padding(.vertical, 9) }.buttonStyle(.borderedProminent).buttonBorderShape(.capsule) }
            }
            .containerBackground(.background, for: .widget)
        } else { Text("Open Cape Street to get your questions").containerBackground(.background, for: .widget) }
    }
}

struct WordView: View {
    @Environment(\.widgetFamily) private var family
    let now: Moment
    private var word: Desk.Idea {
        let start = Calendar.current.startOfDay(for: now.date).timeIntervalSince1970, zone = Double(TimeZone.current.secondsFromGMT())
        let day = Int((start + zone) / 86_400), list = now.desk?.ideas ?? []
        if let today = list.first(where: { $0.day == day }) { return today }
        if !list.isEmpty { return list[(day * 97) % list.count] }
        return Desk.Idea(day: nil, term: "Diversify", meaning: "Spread your money so one mistake can't sink you", skill: nil)
    }
    var body: some View {
        switch family {
        case .accessoryRectangular: VStack(alignment: .leading) { Text(word.term).font(.headline).widgetAccentable(); Text(word.meaning).font(.caption).lineLimit(2) }.frame(maxWidth: .infinity, alignment: .leading).containerBackground(.clear, for: .widget)
        case .accessoryInline: Text("Today: \(word.term)").containerBackground(.clear, for: .widget)
        default:
            VStack(alignment: .leading, spacing: 6) {
                Text(word.skill ?? "Word of the day").font(.caption2.weight(.semibold)).opacity(0.7)
                Text(word.term).font(family == .systemSmall ? .title3 : .title).fontWeight(.heavy).fontDesign(.rounded).minimumScaleFactor(0.6).lineLimit(2).widgetAccentable()
                Text(word.meaning).font(family == .systemSmall ? .caption : .body).minimumScaleFactor(0.8)
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, alignment: .leading).foregroundStyle(Color.ink).widgetURL(link("learn"))
            .containerBackground(for: .widget) { LinearGradient(colors: [Color(red: 0.86, green: 0.93, blue: 1), Color(red: 0.7, green: 0.84, blue: 1)], startPoint: .top, endPoint: .bottom) }
        }
    }
}

struct MarketsWidget: Widget { var body: some WidgetConfiguration { StaticConfiguration(kind: "markets", provider: Live()) { MarketsView(now: $0) }.configurationDisplayName("Live prices").description("The shares you follow, with today's chart.").supportedFamilies([.systemMedium, .systemLarge, .accessoryRectangular]) } }
struct MoneyWidget: Widget { var body: some WidgetConfiguration { StaticConfiguration(kind: "money", provider: Live()) { MoneyView(now: $0) }.configurationDisplayName("Practice portfolio").description("What your practice money is worth right now.").supportedFamilies([.systemSmall, .systemMedium]) } }
struct TodayWidget: Widget { var body: some WidgetConfiguration { StaticConfiguration(kind: "today", provider: Daily()) { TodayView(now: $0) }.configurationDisplayName("Streak and goal").description("Your hero, your streak and what's left today.").supportedFamilies([.systemSmall, .systemMedium]) } }
struct QuizWidget: Widget { var body: some WidgetConfiguration { StaticConfiguration(kind: "quiz", provider: Daily()) { QuizView(now: $0) }.configurationDisplayName("Quick question").description("Answer without opening the app. It counts.").supportedFamilies([.systemLarge]) } }
struct WordWidget: Widget { var body: some WidgetConfiguration { StaticConfiguration(kind: "word", provider: Daily()) { WordView(now: $0) }.configurationDisplayName("Word of the day").description("One money word, every day.").supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline]) } }

@main
struct CapeStreetWidgets: WidgetBundle { var body: some Widget { TodayWidget(); MarketsWidget(); MoneyWidget(); QuizWidget(); WordWidget() } }
