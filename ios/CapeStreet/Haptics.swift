import CoreHaptics
import UIKit

/// Plays the same feels as Android, but with the iPhone's Taptic Engine, which can really do soft and sharp.
/// A feel is a list of [milliseconds, strength] beats, where strength 0 is a pause.
@MainActor
final class Haptics {
    private var engine: CHHapticEngine?
    private let can = CHHapticEngine.capabilitiesForHardware().supportsHaptics

    func play(_ beats: [[Double]], power: Double) {
        guard can else { return }
        do {
            if engine == nil {
                let fresh = try CHHapticEngine()
                fresh.isAutoShutdownEnabled = true
                fresh.playsHapticsOnly = true
                fresh.resetHandler = { [weak self] in Task { @MainActor in self?.engine = nil } }
                engine = fresh
            }
            var at = 0.0, events: [CHHapticEvent] = []
            for beat in beats where beat.count == 2 {
                let length = beat[0] / 1000, strength = beat[1]
                if strength > 0 {
                    let feel = [CHHapticEventParameter(parameterID: .hapticIntensity, value: Float(min(1, strength * (0.35 + 0.65 * power)))), CHHapticEventParameter(parameterID: .hapticSharpness, value: length < 0.03 ? 0.75 : 0.35)]
                    // Short beats are taps. Longer ones are held.
                    events.append(length <= 0.03 ? CHHapticEvent(eventType: .hapticTransient, parameters: feel, relativeTime: at) : CHHapticEvent(eventType: .hapticContinuous, parameters: feel, relativeTime: at, duration: length))
                }
                at += length
            }
            guard !events.isEmpty else { return }
            try engine?.start()
            try engine?.makePlayer(with: CHHapticPattern(events: events, parameters: [])).start(atTime: CHHapticTimeImmediate)
        } catch {
            UIImpactFeedbackGenerator(style: .light).impactOccurred(intensity: power)
        }
    }
}
