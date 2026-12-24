import SwiftUI
import WebKit
import WidgetKit

/// The five places in the tab bar. The names match the web app's own.
enum Place: String, CaseIterable, Identifiable {
    case learn, arcade, trade, mind, squad
    var id: String { rawValue }
    var title: LocalizedStringKey {
        switch self { case .learn: "Learn"; case .arcade: "Play"; case .trade: "Trade"; case .mind: "Mind"; case .squad: "Squad" }
    }
    var symbol: String {
        switch self { case .learn: "book.fill"; case .arcade: "gamecontroller.fill"; case .trade: "chart.xyaxis.line"; case .mind: "brain.head.profile.fill"; case .squad: "person.2.fill" }
    }
}

/// What the page tells us about the player, a few times a second at most.
struct Snapshot: Decodable, Equatable {
    struct Settings: Codable, Equatable { var volume = 0.6, music = 0.3, haptics = true, buzz = 0.8, calm = false, gut = true, goal = 30.0, mode = "light", lang = "en" }
    var ready = false, name = "", level = 1, into = 0.0, need = 1.0, streak = 0, cheddar = 0, hearts = 5, due = 0, tab = "learn", busy = false
    var settings = Settings()
}

/// The shared state between SwiftUI and the game page.
@Observable @MainActor
final class Game: NSObject {
    var now = Snapshot()
    private(set) var place: Place = .learn
    var loaded = false
    var file: URL?
    /// Bars hide during lessons, games and the welcome screens, so the page gets the whole phone.
    var bare: Bool { !loaded || !now.ready || now.busy }

    @ObservationIgnored private let haptics = Haptics()
    @ObservationIgnored private(set) lazy var web: WKWebView = makeWeb()

    private func makeWeb() -> WKWebView {
        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(Files(), forURLScheme: Files.scheme)
        setup.allowsInlineMediaPlayback = true
        setup.mediaTypesRequiringUserActionForPlayback = []
        setup.userContentController.add(Relay(self), name: "cape")
        let web = WKWebView(frame: .zero, configuration: setup)
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .always
        web.allowsBackForwardNavigationGestures = false
        web.navigationDelegate = self
        web.uiDelegate = self
        #if DEBUG
        web.isInspectable = true
        #endif
        web.load(URLRequest(url: Files.home))
        return web
    }

    func run(_ script: String) { web.evaluateJavaScript("window.cape && window.\(script)", completionHandler: nil) }

    /// Opens a tab. Tapping the tab you're on also works, and brings you back from pages like Profile.
    func go(_ to: Place) { place = to; run("cape.go('\(to.rawValue)')") }

    /// Sends one changed setting back to the page, which stays the single place settings are saved.
    func tune(_ key: String, _ value: Any) {
        guard let data = try? JSONSerialization.data(withJSONObject: [key: value]), let json = String(data: data, encoding: .utf8) else { return }
        run("cape.tune(\(json))")
    }

    /// Links like capestreet://mind, used by the widget.
    func follow(_ url: URL) {
        let at = String(url.absoluteString.dropFirst("capestreet://".count)).removingPercentEncoding ?? ""
        if let to = Place(rawValue: at) { return go(to) }
        // Only plain places such as "stock=TCS.NS". Anything else is ignored.
        guard at.wholeMatch(of: /[A-Za-z0-9^.&=-]{1,40}/) != nil else { return }
        run("cape.follow('\(at)')")
    }

    fileprivate func hear(_ body: Any) {
        guard let message = body as? [String: Any], let kind = message["kind"] as? String else { return }
        switch kind {
        case "haptic":
            guard let v = message["value"] as? [String: Any], let touches = v["touches"] as? [[String: Any]] else { return }
            haptics.play(touches, power: v["power"] as? Double ?? 0.8)
        case "state":
            guard let v = message["value"], let data = try? JSONSerialization.data(withJSONObject: v), let next = try? JSONDecoder().decode(Snapshot.self, from: data) else { return }
            withAnimation(.smooth(duration: 0.35)) {
                loaded = true
                now = next
                if let to = Place(rawValue: next.tab) { place = to }
            }
        case "desk":
            guard let v = message["value"], let data = try? JSONSerialization.data(withJSONObject: v) else { return }
            Shelf.save(desk: data)
            WidgetCenter.shared.reloadAllTimelines()
        case "hero":
            guard let text = message["value"] as? String, let png = Data(base64Encoded: text), png.count < 600_000 else { return }
            try? png.write(to: Shelf.face, options: .atomic)
            WidgetCenter.shared.reloadTimelines(ofKind: "today")
        case "back":
            // Answers given on the widget while the game was closed.
            let answers = Shelf.answers
            guard !answers.isEmpty, let data = try? JSONEncoder().encode(["answers": answers]), let json = String(data: data, encoding: .utf8) else { return }
            web.evaluateJavaScript("!!(window.cape && window.cape.desk(\(json)))") { result, _ in if result as? Bool == true { Shelf.told() } }
        default: break
        }
    }
}

/// WebKit keeps a strong hold on message handlers. This keeps it from holding the whole game.
private final class Relay: NSObject, WKScriptMessageHandler {
    weak var game: Game?
    init(_ game: Game) { self.game = game }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) { game?.hear(message.body) }
}

extension Game: WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) {
        if action.shouldPerformDownload { return decisionHandler(.download) }
        guard let url = action.request.url, let scheme = url.scheme else { return decisionHandler(.cancel) }
        if [Files.scheme, "blob", "about", "data"].contains(scheme) { return decisionHandler(.allow) }
        // Everything outside the app opens in Safari or Mail. No other kind of link gets out.
        if ["https", "http", "mailto"].contains(scheme.lowercased()) { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, ["https", "http"].contains(url.scheme?.lowercased() ?? "") { UIApplication.shared.open(url) }
        return nil
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    // Hero cards and backups: saved to a temporary file, then handed to the share sheet.
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping @MainActor @Sendable (URL?) -> Void) {
        let to = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString, directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: to, withIntermediateDirectories: true)
        let place = to.appending(path: suggestedFilename)
        saving = place
        completionHandler(place)
    }
    func downloadDidFinish(_ download: WKDownload) { file = saving; saving = nil }
}

@MainActor private var saving: URL?
