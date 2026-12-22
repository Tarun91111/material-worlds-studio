import { Config } from "@remotion/cli/config";

// Render on the GPU (RTX 3050) through ANGLE: about 14x faster than Remotion's default CPU renderer on this PC.
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
