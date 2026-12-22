import type { FileToolConfig } from "../templates/file-types";
import { FILE_CONFIGS_PDF } from "./files-pdf";
import { FILE_CONFIGS_PDFJS } from "./files-pdfjs";
import { FILE_CONFIGS_FORM_PHOTO } from "./files-form-photo";
import { FILE_CONFIGS_IMAGE, FILE_CONFIGS_IMAGE_FX } from "./files-image";
import { FILE_CONFIGS_DOCUMENT } from "./files-document";
import { FILE_CONFIGS_FILES } from "./files-files";
import { FILE_CONFIGS_MEDIA } from "./files-media";
import { FILE_CONFIGS_PRINT } from "./files-print";

/** Every tool served by the shared file template (templates/file-tool.tsx), keyed by registry id. */
export const FILE_CONFIGS: Record<string, FileToolConfig> = {
  ...FILE_CONFIGS_PDF,
  ...FILE_CONFIGS_PDFJS,
  ...FILE_CONFIGS_IMAGE,
  ...FILE_CONFIGS_FORM_PHOTO,
  ...FILE_CONFIGS_IMAGE_FX,
  ...FILE_CONFIGS_DOCUMENT,
  ...FILE_CONFIGS_FILES,
  ...FILE_CONFIGS_MEDIA,
  ...FILE_CONFIGS_PRINT,
};
