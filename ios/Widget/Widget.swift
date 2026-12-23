import SwiftUI
import WidgetKit

/// One money word a day, on the Home Screen and the Lock Screen.
struct Word: Decodable { let term: String, meaning: String }
struct Entry: TimelineEntry { let date: Date, word: Word }

struct Words: TimelineProvider {
    private static let all: [Word] = {
        guard let url = Bundle.main.url(forResource: "words", withExtension: "json"), let data = try? Data(contentsOf: url), let words = try? JSONDecoder().decode([Word].self, from: data), !words.isEmpty else { return [Word(term: "Diversify", meaning: "Spread your money so one mistake can't sink you")] }
        return words
    }()
    /// 7919 is prime, so this walks through every word before any repeats.
    private func word(on date: Date) -> Word { let day = Int(date.timeIntervalSince1970 / 86_400); return Self.all[(day * 7919) % Self.all.count] }

    func placeholder(in context: Context) -> Entry { Entry(date: .now, word: Self.all[0]) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(Entry(date: .now, word: word(on: .now))) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let start = Calendar.current.startOfDay(for: .now), days = (0..<7).compactMap { Calendar.current.date(byAdding: .day, value: $0, to: start) }
        completion(Timeline(entries: days.map { Entry(date: $0, word: word(on: $0.addingTimeInterval(43_200))) }, policy: .atEnd))
    }
}

struct WordView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry

    var body: some View {
        switch family {
        case .accessoryRectangular:
            VStack(alignment: .leading) { Text(entry.word.term).font(.headline).widgetAccentable(); Text(entry.word.meaning).font(.caption).lineLimit(2) }.frame(maxWidth: .infinity, alignment: .leading)
        case .accessoryInline: Text("Today: \(entry.word.term)")
        default:
            VStack(alignment: .leading, spacing: 6) {
                Text("Word of the day").font(.caption2.weight(.semibold)).opacity(0.7)
                Text(entry.word.term).font(family == .systemSmall ? .title3 : .title).fontWeight(.heavy).fontDesign(.rounded).minimumScaleFactor(0.6).lineLimit(2).widgetAccentable()
                Text(entry.word.meaning).font(family == .systemSmall ? .caption : .body).minimumScaleFactor(0.8)
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, alignment: .leading).foregroundStyle(Color(red: 0.09, green: 0.07, blue: 0.17))
        }
    }
}

@main
struct CapeStreetWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "word", provider: Words()) { entry in
            WordView(entry: entry).widgetURL(URL(string: "capestreet://learn"))
                .containerBackground(for: .widget) { LinearGradient(colors: [Color(red: 1, green: 0.82, blue: 0.25), Color(red: 1, green: 0.65, blue: 0.12)], startPoint: .top, endPoint: .bottom) }
        }
        .configurationDisplayName("Word of the day").description("One money word, every day.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}
