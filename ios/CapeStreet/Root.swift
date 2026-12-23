import SwiftUI
import WebKit

struct Root: View {
    @Bindable var game: Game
    @State private var you = false

    var body: some View {
        TabView(selection: Binding(get: { game.place }, set: { game.go($0) })) {
            ForEach(Place.allCases) { place in
                Tab(place.title, systemImage: place.symbol, value: place) {
                    Page(game: game, active: game.place == place)
                        .ignoresSafeArea(edges: .bottom)
                        .safeAreaInset(edge: .top, spacing: 0) { if !game.bare { TopBar(game: game, you: $you).transition(.move(edge: .top).combined(with: .opacity)) } }
                        .background(Color(.systemGroupedBackground))
                        .toolbarVisibility(game.bare ? .hidden : .visible, for: .tabBar)
                }
                .badge(place == .mind ? game.now.due : 0)
            }
        }
        .tabBarMinimizeBehavior(.onScrollDown)
        .tabViewBottomAccessory { if !game.bare { Nudge(game: game) } }
        .tint(Color.accentColor)
        .overlay { if !game.loaded { Splash().transition(.opacity) } }
        .sheet(isPresented: $you) { You(game: game) }
        .sheet(item: $game.file) { url in ShareSheet(url: url).presentationDetents([.medium, .large]) }
        .preferredColorScheme(game.now.settings.mode == "dark" ? .dark : game.now.settings.mode == "light" ? .light : nil)
    }
}

extension URL: @retroactive Identifiable { public var id: String { absoluteString } }

/// Every tab shows the same page. Whichever tab is open borrows the one web view.
private struct Page: UIViewRepresentable {
    let game: Game
    let active: Bool
    func makeUIView(context: Context) -> UIView { UIView() }
    func updateUIView(_ box: UIView, context: Context) {
        guard active, game.web.superview !== box else { return }
        let web = game.web
        web.removeFromSuperview()
        web.translatesAutoresizingMaskIntoConstraints = false
        box.addSubview(web)
        NSLayoutConstraint.activate([web.topAnchor.constraint(equalTo: box.topAnchor), web.bottomAnchor.constraint(equalTo: box.bottomAnchor), web.leadingAnchor.constraint(equalTo: box.leadingAnchor), web.trailingAnchor.constraint(equalTo: box.trailingAnchor)])
    }
}

/// Streak, cheddar and hearts, as separate drops of glass that merge when they touch.
private struct TopBar: View {
    let game: Game
    @Binding var you: Bool

    var body: some View {
        GlassEffectContainer(spacing: 10) {
            HStack(spacing: 8) {
                Button { you = true } label: {
                    HStack(spacing: 8) {
                        Gauge(value: min(game.now.into, game.now.need), in: 0...max(1, game.now.need)) { } currentValueLabel: { Text("\(game.now.level)").font(.headline.monospacedDigit()) }
                            .gaugeStyle(.accessoryCircularCapacity).tint(.accentColor).scaleEffect(0.6).frame(width: 36, height: 36)
                        Text(game.now.name).font(.subheadline.weight(.semibold)).lineLimit(1)
                    }
                    .padding(.trailing, 14).padding(.leading, 4).frame(height: 44)
                }
                .buttonStyle(.plain).glassEffect(.regular.interactive(), in: .capsule)
                .accessibilityLabel("\(game.now.name), level \(game.now.level)")
                Spacer(minLength: 0)
                stat("flame.fill", .orange, "\(game.now.streak)", "\(game.now.streak) day streak") { game.run("cape.open('quests')") }
                stat("circle.hexagongrid.fill", .yellow, "\(game.now.cheddar)", "\(game.now.cheddar) cheddar") { game.run("cape.go('shop')") }
                stat("heart.fill", .pink, game.now.hearts < 0 ? "∞" : "\(game.now.hearts)", game.now.hearts < 0 ? "Unlimited hearts" : "\(game.now.hearts) hearts") { game.run("cape.open('hearts')") }
            }
            .padding(.horizontal, 14).padding(.vertical, 4)
        }
    }

    private func stat(_ symbol: String, _ color: Color, _ value: String, _ label: String, tap: @escaping () -> Void) -> some View {
        Button(action: tap) {
            HStack(spacing: 5) {
                Image(systemName: symbol).foregroundStyle(color).symbolEffect(.bounce, value: value)
                Text(value).font(.subheadline.weight(.bold).monospacedDigit()).contentTransition(.numericText())
            }
            .padding(.horizontal, 12).frame(height: 44)
        }
        .buttonStyle(.plain).glassEffect(.regular.interactive(), in: .capsule).accessibilityLabel(label)
    }
}

/// Sits on top of the tab bar, the way Now Playing does in Music.
private struct Nudge: View {
    let game: Game
    var body: some View {
        Button { if game.now.due > 0 { game.run("cape.review()") } else { game.go(.learn); game.run("cape.resume()") } } label: {
            HStack(spacing: 12) {
                Image(systemName: game.now.due > 0 ? "brain.head.profile.fill" : "play.fill").foregroundStyle(.tint)
                Text(game.now.due > 0 ? "\(game.now.due) skills are fading" : "Carry on learning").font(.subheadline.weight(.semibold))
                Spacer()
                Text(game.now.due > 0 ? "Review" : "Play").font(.subheadline.weight(.bold)).foregroundStyle(.tint)
            }
            .padding(.horizontal, 16).contentShape(.rect)
        }
        .buttonStyle(.plain)
    }
}

/// The mask, drawn as a shape so it can wink while the page loads.
struct Mask: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        let s = r.width / 200
        func at(_ x: Double, _ y: Double) -> CGPoint { CGPoint(x: r.minX + (x - 20) * s, y: r.minY + (y - 72) * s) }
        p.move(to: at(24, 100))
        p.addCurve(to: at(56, 73), control1: at(22, 82), control2: at(36, 70))
        p.addCurve(to: at(120, 85), control1: at(81, 76), control2: at(98, 85))
        p.addCurve(to: at(184, 73), control1: at(142, 85), control2: at(159, 76))
        p.addCurve(to: at(216, 100), control1: at(204, 70), control2: at(218, 82))
        p.addCurve(to: at(154, 180), control1: at(212, 146), control2: at(188, 180))
        p.addCurve(to: at(120, 166), control1: at(136, 180), control2: at(132, 166))
        p.addCurve(to: at(86, 180), control1: at(108, 166), control2: at(104, 180))
        p.addCurve(to: at(24, 100), control1: at(52, 180), control2: at(28, 146))
        p.closeSubpath()
        return p
    }
}

private struct Splash: View {
    @State private var wink = false
    var body: some View {
        ZStack {
            Color.accentColor.ignoresSafeArea()
            Mask().fill(Color(red: 0.09, green: 0.07, blue: 0.17)).frame(width: 190, height: 104)
                .overlay {
                    HStack(spacing: 58) {
                        Capsule().frame(width: 20, height: wink ? 5 : 34)
                        Image(systemName: "chevron.up").font(.system(size: 34, weight: .black))
                    }
                    .foregroundStyle(.white).offset(y: -4)
                }
                .scaleEffect(wink ? 1.05 : 1)
        }
        .onAppear { withAnimation(.bouncy(duration: 0.5).repeatForever(autoreverses: true).delay(0.6)) { wink = true } }
        .accessibilityLabel("Cape Street is opening")
    }
}

struct ShareSheet: UIViewControllerRepresentable {
    let url: URL
    func makeUIViewController(context: Context) -> UIActivityViewController { UIActivityViewController(activityItems: [url], applicationActivities: nil) }
    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}
