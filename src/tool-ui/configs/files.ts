import type { FileToolConfig } from "../templates/file-types";
import { FILE_CONFIGS_PDF } from "./files-pdf";

/** Every tool served by the shared file template (templates/file-tool.tsx), keyed by registry id. */
export const FILE_CONFIGS: Record<string, FileToolConfig> = {
  ...FILE_CONFIGS_PDF,
};
