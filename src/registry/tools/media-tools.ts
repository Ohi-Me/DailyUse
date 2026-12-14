import { defineTool } from "../define";
import type { ToolInput } from "../schema";

const AUDIO = ["mp3", "wav", "ogg", "m4a", "aac", "flac", "opus", "webm"];
const VIDEO = ["mp4", "webm", "mov", "m4v", "mkv"];
type Cat = "audio" | "video" | "image";
const tool = (
  id: string, slug: string, name: string, group: string, icon: string, popularity: number, summary: string,
  tags: string[], aliases: string[], faq: [string, string], related: string[],
  o: { accept?: string[]; multiple?: boolean; out?: string[]; outKind?: "file" | "files" | "text"; inputKind?: "files" | "text"; seoTitle?: string } = {},
): ToolInput =>
  defineTool({
    id, slug, name, category: id.split(".")[0] as Cat, group, template: "file-transform", icon, popularity, summary, tags, aliases, verbs: [],
    input: o.inputKind === "text" ? { kind: "text" } : { kind: "files", accept: o.accept ?? AUDIO, multiple: o.multiple ?? false, maxSizeMB: 500 },
    output: { kind: o.outKind ?? "file", formats: o.out ?? ["wav"] }, presets: [], faq: [faq], related, seoTitle: o.seoTitle, addedAt: "2026-12-14",
  });

const LOCAL: [string, string] = ["Which formats can I open?", "Anything your browser can play: MP3, WAV, M4A/AAC, OGG/Opus, FLAC and WebM audio, and MP4, WebM and most MOV videos."];
const WAVQ: [string, string] = ["Why is the result a WAV file?", "WAV is lossless and plays everywhere, so no quality is lost. Browsers can't encode MP3 without large add-ons."];

export const mediaTools: ToolInput[] = [
  tool("audio.convert-to-wav", "audio-to-wav", "Audio to WAV Converter", "Convert", "AudioLines", 56,
    "Convert MP3, M4A, OGG, FLAC and more to WAV, with sample rate, channel and bit-depth choices.",
    ["wav", "convert", "mp3", "m4a", "flac"], ["mp3 to wav", "m4a to wav", "ogg to wav", "flac to wav", "convert audio"], WAVQ, ["audio.trim", "video.extract-audio"], { multiple: true }),
  tool("audio.trim", "trim-audio", "Trim Audio & Ringtone Cutter", "Edit", "Scissors", 64,
    "Cut a clip from any song or recording by start and end time, with optional fades: great for ringtones.",
    ["trim", "cut", "ringtone", "clip", "mp3"], ["mp3 cutter", "ringtone maker", "cut audio", "audio trimmer"], LOCAL, ["audio.fade", "audio.merge"]),
  tool("audio.volume", "change-audio-volume", "Change Audio Volume", "Edit", "AudioWaveform", 42,
    "Make audio louder or quieter by a set number of decibels.",
    ["volume", "louder", "quieter", "gain", "boost"], ["increase mp3 volume", "make audio louder", "volume booster", "reduce volume"], ["How much louder is +6 dB?", "About twice the amplitude; most people hear +10 dB as twice as loud."], ["audio.normalize"], { multiple: true }),
  tool("audio.normalize", "normalize-audio", "Normalize Audio", "Edit", "AudioWaveform", 38,
    "Bring audio up to a target peak level so quiet recordings are as loud as possible without clipping.",
    ["normalize", "peak", "loudness", "level"], ["normalise audio", "audio normalizer", "even out volume"], LOCAL, ["audio.volume", "audio.info"], { multiple: true }),
  tool("audio.fade", "fade-audio", "Fade In / Fade Out Audio", "Edit", "AudioLines", 30,
    "Add a smooth fade in at the start and fade out at the end of any audio.",
    ["fade", "fade in", "fade out", "smooth"], ["add fade to mp3", "audio fade out"], LOCAL, ["audio.trim"]),
  tool("audio.reverse", "reverse-audio", "Reverse Audio", "Edit", "RotateCcw", 26,
    "Play any audio backwards: hidden messages, sound effects and fun.",
    ["reverse", "backwards", "effect"], ["play audio backwards", "reverse song", "backwards audio"], LOCAL, ["audio.speed"]),
  tool("audio.merge", "merge-audio", "Merge Audio Files", "Edit", "Combine", 50,
    "Join songs and recordings into one file in any order, with optional gaps and fades.",
    ["merge", "join", "combine", "concatenate"], ["join mp3 files", "combine audio", "audio joiner", "merge songs"], LOCAL, ["audio.trim"], { multiple: true }),
  tool("audio.channels", "stereo-to-mono", "Stereo to Mono & Channel Tool", "Convert", "AudioLines", 28,
    "Mix stereo to mono, keep one side, swap left and right, or turn mono into stereo.",
    ["mono", "stereo", "channels", "left", "right"], ["stereo to mono", "mono to stereo", "swap audio channels", "remove one channel"], LOCAL, ["audio.convert-to-wav"], { multiple: true }),
  tool("audio.remove-silence", "remove-silence-from-audio", "Remove Silence from Audio", "Edit", "AudioWaveform", 34,
    "Cut dead air from the start and end of recordings and shorten long pauses in voice notes and podcasts.",
    ["silence", "pauses", "podcast", "voice note"], ["remove silence", "cut pauses", "trim silence", "tighten recording"], LOCAL, ["audio.trim", "audio.normalize"]),
  tool("audio.speed", "change-audio-speed", "Change Audio Speed (Speed Up / Slow Down)", "Edit", "Gauge", 36,
    "Speed up or slow down audio from 0.25× to 4×, with the pitch moving like a tape: nightcore or slowed.",
    ["speed", "tempo", "nightcore", "slowed", "pitch"], ["speed up audio", "slow down song", "nightcore maker", "slowed reverb"], ["Does the pitch change?", "Yes: like a record player, faster is higher and slower is lower. The result shows the change in semitones."], ["audio.reverse"]),
  tool("audio.info", "audio-info", "Audio File Info & Loudness", "Convert", "Info", 24,
    "Length, channels, sample rate, bitrate, peak and loudness of audio files.",
    ["info", "duration", "bitrate", "loudness", "metadata"], ["audio duration", "mp3 bitrate checker", "audio length"], LOCAL, ["audio.normalize"], { multiple: true, outKind: "text" }),
  tool("audio.waveform-image", "audio-waveform-image", "Audio Waveform Image", "Generate", "AudioWaveform", 26,
    "Turn a song or podcast into a waveform or bar image in your colours, for artwork and videos.",
    ["waveform", "image", "podcast", "visualizer"], ["waveform generator", "soundwave image", "audio to image"], LOCAL, ["audio.info"], { out: ["png"] }),
  tool("audio.tone-generator", "tone-generator", "Tone Generator (Frequency)", "Generate", "Radio", 40,
    "Generate sine, square, triangle or sawtooth tones at any frequency to test speakers or tune.",
    ["tone", "frequency", "hz", "sine", "test"], ["online tone generator", "440 hz tone", "frequency generator", "speaker test tone"], ["Is it safe for my ears?", "Start at a low volume. Very high or very low tones can be loud even when they seem quiet."], ["audio.noise-generator"], { inputKind: "text" }),
  tool("audio.noise-generator", "white-noise-generator", "White, Pink & Brown Noise Generator", "Generate", "Waves", 38,
    "Make white, pink or brown noise of any length to download, for sleep, focus or masking sound.",
    ["white noise", "pink noise", "brown noise", "sleep", "focus"], ["white noise download", "brown noise", "pink noise generator", "sleep sounds"], ["Which noise is best for sleep?", "Many people find pink or brown noise softer than white noise because they have less high-frequency hiss."], ["audio.tone-generator"], { inputKind: "text" }),
  tool("video.extract-audio", "extract-audio-from-video", "Extract Audio from Video", "Convert", "AudioLines", 58,
    "Save the soundtrack of an MP4, WebM or MOV video as an audio file.",
    ["video", "audio", "extract", "mp4", "soundtrack"], ["video to audio", "mp4 to wav", "get audio from video", "extract sound"], ["Which videos work?", "Anything your browser can play: MP4 (H.264/AAC), WebM and most MOV files."], ["audio.convert-to-wav", "video.to-gif"], { accept: VIDEO }),
  tool("video.to-gif", "video-to-gif", "Video to GIF", "Convert", "Images", 66,
    "Turn a part of a video into an animated GIF with your choice of length, frame rate and size.",
    ["gif", "video", "animated", "mp4 to gif"], ["mp4 to gif", "make gif from video", "gif maker", "convert video to gif"], ["How do I keep the GIF small?", "Use a short clip, 8–12 frames per second and a width of 320–480 px."], ["image.gif-maker", "video.frame-extractor"], { accept: VIDEO, out: ["gif"] }),
  tool("video.frame-extractor", "video-frame-extractor", "Video Frame Extractor", "Extract", "Images", 44,
    "Save stills from a video at full resolution: one frame, a frame every few seconds or a set number.",
    ["frames", "screenshot", "thumbnail", "still"], ["video to images", "extract frames from video", "video screenshot", "video to jpg"], LOCAL, ["video.contact-sheet", "video.to-gif"], { accept: VIDEO, outKind: "files", out: ["jpg", "png", "webp"] }),
  tool("video.contact-sheet", "video-contact-sheet", "Video Thumbnail Sheet", "Extract", "Grid3x3", 22,
    "One image with a grid of evenly spaced thumbnails and timestamps: a preview of a whole video.",
    ["contact sheet", "thumbnails", "preview", "storyboard"], ["video thumbnails grid", "contact sheet maker", "video preview image"], LOCAL, ["video.frame-extractor"], { accept: VIDEO, out: ["jpg"] }),
  tool("video.info", "video-info", "Video Info (Resolution, Length)", "Extract", "Info", 28,
    "Resolution, aspect ratio, length, size and bitrate of video files.",
    ["resolution", "duration", "bitrate", "aspect ratio"], ["video resolution checker", "video length", "check video quality"], LOCAL, ["video.contact-sheet"], { accept: VIDEO, multiple: true, outKind: "text" }),
  tool("image.gif-maker", "gif-maker", "GIF Maker (Images to GIF)", "Convert", "Images", 60,
    "Make an animated GIF from photos or frames, with timing, size and looping options.",
    ["gif", "animated", "slideshow", "frames"], ["images to gif", "make animated gif", "photo to gif", "gif creator"], ["Can I change the order?", "Yes. Drag the images in the list; the GIF plays top to bottom."], ["video.to-gif"], { accept: ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif"], multiple: true, out: ["gif"] }),
];
