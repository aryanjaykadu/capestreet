import CoreHaptics
import UIKit

/// Plays the same feels as Android on the iPhone's Taptic Engine.
/// A feel is a list of touches: when each one lands, how strong it is, how sharp, and how long it's held.
@MainActor
final class Haptics {
    private var engine: CHHapticEngine?
    private let can = CHHapticEngine.capabilitiesForHardware().supportsHaptics

    func play(_ touches: [[String: Any]], power: Double) {
        guard can else { return }
        do {
            if engine == nil {
                let fresh = try CHHapticEngine()
                fresh.isAutoShutdownEnabled = true
                fresh.playsHapticsOnly = true
                fresh.resetHandler = { [weak self] in Task { @MainActor in self?.engine = nil } }
                engine = fresh
            }
            var events: [CHHapticEvent] = [], curves: [CHHapticParameterCurve] = []
            for touch in touches {
                func number(_ key: String, _ other: Double = 0) -> Double { (touch[key] as? NSNumber)?.doubleValue ?? other }
                let at = number("at") / 1000, held = number("ms") / 1000, from = number("k") * (0.4 + 0.6 * power), to = number("to") * (0.4 + 0.6 * power), sharp = Float(number("s", 0.7)), top = Float(min(1, max(from, to)))
                guard top > 0.02 else { continue }
                let feel = [CHHapticEventParameter(parameterID: .hapticIntensity, value: top), CHHapticEventParameter(parameterID: .hapticSharpness, value: sharp)]
                if held <= 0 { events.append(CHHapticEvent(eventType: .hapticTransient, parameters: feel, relativeTime: at)); continue }
                events.append(CHHapticEvent(eventType: .hapticContinuous, parameters: feel, relativeTime: at, duration: held))
                // A curve scales everything playing at that moment, so it's put back to full straight after.
                curves.append(CHHapticParameterCurve(parameterID: .hapticIntensityControl, controlPoints: [.init(relativeTime: 0, value: Float(from) / top), .init(relativeTime: held, value: Float(to) / top), .init(relativeTime: held + 0.01, value: 1)], relativeTime: at))
            }
            guard !events.isEmpty else { return }
            try engine?.start()
            try engine?.makePlayer(with: CHHapticPattern(events: events, parameterCurves: curves)).start(atTime: CHHapticTimeImmediate)
        } catch {
            UIImpactFeedbackGenerator(style: .light).impactOccurred(intensity: power)
        }
    }
}
