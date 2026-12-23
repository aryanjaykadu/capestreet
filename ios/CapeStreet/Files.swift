import Foundation
import UniformTypeIdentifiers
import WebKit

/// Serves the game from inside the app, so it opens instantly and works on a plane.
/// Only market prices, search and checkout go out, to our own server.
final class Files: NSObject, WKURLSchemeHandler {
    static let scheme = "cape"
    /// "localhost" makes WebKit treat the page as secure, which friends and passkeys need.
    static let home = URL(string: "cape://localhost/index.html")!
    private static let server = URL(string: "https://capestreet.vercel.app")!
    private var open: [ObjectIdentifier: Task<Void, Never>] = [:]
    private let root = Bundle.main.resourceURL!.appending(path: "www", directoryHint: .isDirectory)

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let id = ObjectIdentifier(task), request = task.request
        open[id] = Task { @MainActor [weak self] in
            guard let self, let url = request.url else { return }
            do {
                let (data, response) = url.path().hasPrefix("/api/") ? try await self.ask(request, url) : try self.read(url)
                guard self.open[id] != nil else { return }
                task.didReceive(response); task.didReceive(data); task.didFinish()
            } catch {
                guard self.open[id] != nil else { return }
                task.didFailWithError(error)
            }
            self.open[id] = nil
        }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) { open.removeValue(forKey: ObjectIdentifier(task))?.cancel() }

    private func read(_ url: URL) throws -> (Data, URLResponse) {
        let path = url.path(percentEncoded: false), wanted = root.appending(path: path == "/" ? "index.html" : String(path.dropFirst())).standardizedFileURL
        // Nothing outside the www folder, whatever the address says.
        guard wanted.path().hasPrefix(root.standardizedFileURL.path()) else { throw URLError(.noPermissionsToReadFile) }
        guard let data = try? Data(contentsOf: wanted, options: .mappedIfSafe) else {
            return (Data(), HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain"])!)
        }
        let headers = ["Content-Type": Self.type(wanted.pathExtension), "Content-Length": "\(data.count)", "Cache-Control": "no-cache"]
        return (data, HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!)
    }

    private func ask(_ request: URLRequest, _ url: URL) async throws -> (Data, URLResponse) {
        var parts = URLComponents(url: Self.server, resolvingAgainstBaseURL: false)!
        parts.path = url.path(); parts.percentEncodedQuery = url.query(percentEncoded: true)
        var out = URLRequest(url: parts.url!, timeoutInterval: 20)
        out.httpMethod = request.httpMethod; out.httpBody = request.httpBody
        if let type = request.value(forHTTPHeaderField: "Content-Type") { out.setValue(type, forHTTPHeaderField: "Content-Type") }
        let (data, response) = try await URLSession.shared.data(for: out), http = response as? HTTPURLResponse
        return (data, HTTPURLResponse(url: url, statusCode: http?.statusCode ?? 502, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": http?.value(forHTTPHeaderField: "Content-Type") ?? "application/json"])!)
    }

    private static func type(_ ext: String) -> String {
        switch ext {
        case "js", "mjs": "text/javascript"
        case "css": "text/css"
        case "html": "text/html; charset=utf-8"
        case "json", "webmanifest": "application/json"
        case "wasm": "application/wasm"
        case "svg": "image/svg+xml"
        case "woff2": "font/woff2"
        default: UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
        }
    }
}
