import AVFoundation
struct Event: Decodable {
 let time: Double
 let program, note, velocity: UInt8
 let pan: Float
}
let bank = URL(fileURLWithPath:"/System/Library/Components/CoreAudio.component/Contents/Resources/gs_instruments.dls")
let engine = AVAudioEngine()
let format = AVAudioFormat(standardFormatWithSampleRate:44100,channels:2)!
let mixer = engine.mainMixerNode
let events = try JSONDecoder().decode([Event].self,from:FileHandle.standardInput.readDataToEndOfFile())
var voices:[UInt8:AVAudioUnitSampler] = [:]
for event in events where voices[event.program] == nil {
 let voice = AVAudioUnitSampler()
 voices[event.program] = voice
 engine.attach(voice)
 engine.connect(voice,to:mixer,format:format)
 try voice.loadSoundBankInstrument(at:bank,program:event.program,bankMSB:121,bankLSB:0)
 voice.pan = event.pan
 voice.masterGain = -10
}
let hall = AVAudioUnitReverb()
engine.attach(hall)
engine.disconnectNodeOutput(mixer)
engine.connect(mixer,to:hall,format:format)
engine.connect(hall,to:engine.outputNode,format:format)
hall.loadFactoryPreset(.mediumHall)
hall.wetDryMix = 14
try engine.enableManualRenderingMode(.offline,format:format,maximumFrameCount:4096)
try engine.start()
let buffer = AVAudioPCMBuffer(pcmFormat:format,frameCapacity:4096)!
let file = try AVAudioFile(forWriting:URL(fileURLWithPath:CommandLine.arguments[1]),settings:format.settings)
for event in events {
 let target = Int64((event.time*44100).rounded())
 while engine.manualRenderingSampleTime < target {
  let n = min(4096,target-engine.manualRenderingSampleTime)
  let result = try engine.renderOffline(UInt32(n),to:buffer)
  if result == .success { try file.write(from:buffer) }
  else if result != .cannotDoInCurrentContext { fatalError("Render error") }
 }
 let v = voices[event.program]!
 if event.velocity > 0 { v.startNote(event.note,withVelocity:event.velocity,onChannel:0) }
 else { v.stopNote(event.note,onChannel:0) }
}
engine.stop()
