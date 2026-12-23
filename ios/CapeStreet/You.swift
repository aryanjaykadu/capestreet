import SwiftUI

/// The profile and quick settings, all native. Changes go straight to the page, which saves them.
struct You: View {
    let game: Game
    @Environment(\.dismiss) private var dismiss
    @State private var s = Snapshot.Settings()

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 18) {
                    VStack(spacing: 6) {
                        Image("HappyCash").resizable().scaledToFit().frame(width: 84)
                        Text(game.now.name).font(.title.bold())
                        Text("Level \(game.now.level)").foregroundStyle(.secondary)
                        ProgressView(value: min(game.now.into, game.now.need), total: max(1, game.now.need)).frame(maxWidth: 220)
                    }
                    .padding(.top, 8)

                    panel {
                        slider("Effects", "speaker.wave.2.fill", $s.volume, .teal) { game.tune("volume", $0) }
                        Divider()
                        slider("Music", "music.note", $s.music, .indigo) { game.tune("music", $0) }
                        Divider()
                        Toggle(isOn: bind(\.haptics, "haptics")) { Label("Haptics", systemImage: "iphone.radiowaves.left.and.right") }
                        if s.haptics { slider("Strength", "waveform.path", $s.buzz, .pink) { game.tune("buzz", $0) } }
                    }
                    panel {
                        slider("Daily goal, \(Int(s.goal)) XP", "bolt.fill", Binding(get: { (s.goal - 10) / 90 }, set: { s.goal = ((10 + $0 * 90) / 5).rounded() * 5 }), .orange) { game.tune("goal", Int(((10 + $0 * 90) / 5).rounded()) * 5) }
                        Divider()
                        Toggle(isOn: bind(\.gut, "gut")) { Label("Gut check", systemImage: "checkmark.seal.fill") }
                        Divider()
                        Toggle(isOn: bind(\.calm, "calm")) { Label("Calm mode", systemImage: "leaf.fill") }
                    }
                    panel {
                        Picker(selection: Binding(get: { s.mode }, set: { s.mode = $0; game.tune("mode", $0) })) { Text("Light").tag("light"); Text("Dark").tag("dark"); Text("Auto").tag("auto") } label: { Label("Appearance", systemImage: "circle.lefthalf.filled") }
                            .pickerStyle(.segmented)
                        Picker(selection: Binding(get: { s.lang }, set: { s.lang = $0; game.tune("lang", $0) })) { Text("English").tag("en"); Text("हिन्दी").tag("hi"); Text("Hinglish").tag("hinglish"); Text("Español").tag("es") } label: { Label("Language", systemImage: "globe") }
                            .pickerStyle(.menu)
                    }
                    GlassEffectContainer(spacing: 12) {
                        HStack(spacing: 12) {
                            Button { leave("cape.open('profile')") } label: { Label("Profile", systemImage: "person.crop.circle").frame(maxWidth: .infinity, minHeight: 34) }.buttonStyle(.glassProminent)
                            Button { leave("cape.open('settings')") } label: { Label("All settings", systemImage: "gearshape").frame(maxWidth: .infinity, minHeight: 34) }.buttonStyle(.glass)
                        }
                    }
                }
                .padding(.horizontal, 18).padding(.bottom, 30)
            }
            .navigationTitle("You").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button("Close", systemImage: "xmark") { dismiss() } } }
        }
        .presentationDetents([.medium, .large])
        .onAppear { s = game.now.settings }
    }

    private func leave(_ script: String) { dismiss(); game.run(script) }
    private func bind(_ key: WritableKeyPath<Snapshot.Settings, Bool>, _ name: String) -> Binding<Bool> { Binding(get: { s[keyPath: key] }, set: { s[keyPath: key] = $0; game.tune(name, $0) }) }
    private func panel<Content: View>(@ViewBuilder _ content: () -> Content) -> some View { VStack(alignment: .leading, spacing: 14, content: content).padding(18).background(.background.secondary, in: .rect(cornerRadius: 28)) }
    private func slider(_ title: String, _ symbol: String, _ value: Binding<Double>, _ tint: Color, done: @escaping (Double) -> Void) -> some View {
        VStack(alignment: .leading, spacing: 4) { Label(title, systemImage: symbol).font(.subheadline.weight(.medium)); GlassSlider(value: value, label: title, tint: tint, done: done) }
    }
}

/// A slider with a real Liquid Glass thumb. It swells while you hold it, and stretches in the direction you drag.
struct GlassSlider: View {
    @Binding var value: Double
    let label: String
    var tint: Color = .accentColor
    var done: (Double) -> Void = { _ in }
    @State private var held = false
    @State private var stretch = 0.0
    @State private var tick = 0

    var body: some View {
        GeometryReader { box in
            let thumb = 46.0, track = max(1, box.size.width - thumb), x = track * min(1, max(0, value))
            ZStack(alignment: .leading) {
                Capsule().fill(.quaternary).frame(height: 8)
                Capsule().fill(tint.gradient).frame(width: x + thumb / 2, height: 8)
                Color.clear.frame(width: thumb, height: 30)
                    .glassEffect(.regular.interactive(), in: .capsule)
                    .scaleEffect(x: held ? 1.25 + min(0.3, abs(stretch) / 60) : 1, y: held ? 1.3 - min(0.2, abs(stretch) / 90) : 1)
                    .offset(x: x)
            }
            .frame(maxHeight: .infinity)
            .contentShape(.rect)
            .gesture(DragGesture(minimumDistance: 0)
                .onChanged { drag in
                    let next = min(1, max(0, (drag.location.x - thumb / 2) / track))
                    if Int(next * 10) != Int(value * 10) { tick += 1 }
                    withAnimation(.interactiveSpring) { held = true; stretch = drag.velocity.width / 30; value = next }
                }
                .onEnded { _ in withAnimation(.bouncy) { held = false; stretch = 0 }; done(value) })
        }
        .frame(height: 44)
        .sensoryFeedback(.selection, trigger: tick)
        .accessibilityRepresentation { Slider(value: $value) { Text(label) } onEditingChanged: { if !$0 { done(value) } } }
    }
}
