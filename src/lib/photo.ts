/**
 * Makes a small square profile picture. Redrawing it on a canvas also drops everything hidden in the original file,
 * such as the place where it was taken.
 */
export async function squarePhoto(file: File, size = 192): Promise<string> {
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const x = canvas.getContext("2d");
    if (!x) throw new Error("No canvas");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, size, size);
    const side = Math.min(image.width, image.height);
    // Faces are usually above the middle of a tall photo.
    x.drawImage(image, (image.width - side) / 2, (image.height - side) * 0.35, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    image.close();
  }
}

/** How a character is saved: standing in its doorway, cut to a circle, or alone on a see-through background. */
export type Frame = "square" | "round" | "cutout";

/** A character as a PNG, to use as a profile picture anywhere else. */
export async function portraitPng(art: SVGSVGElement, hue: number, frame: Frame = "square", size = 1024): Promise<Blob> {
  const copy = art.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", String(size));
  copy.setAttribute("height", String(size));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    await new Promise<unknown>((done, fail) => {
      image.onload = done;
      image.onerror = () => fail(new Error("The drawing couldn't be read"));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const x = canvas.getContext("2d");
    if (!x) throw new Error("No canvas");
    // The drawing's own units: 64 by 64.
    x.scale(size / 64, size / 64);
    const circle = (r: number) => {
      const path = new Path2D();
      path.arc(32, 32, r, 0, Math.PI * 2);
      return path;
    };
    if (frame === "round") x.clip(circle(32));
    if (frame !== "cutout") {
      x.fillStyle = `oklch(0.83 0.115 ${hue})`;
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = `oklch(0.945 0.042 ${hue})`;
      x.fill(frame === "round" ? circle(29.44) : new Path2D("M6 64V31C6 15.5 17.5 5 32 5s26 10.5 26 26v33Z"));
    }
    if (frame === "square") x.drawImage(image, 2, 4, 60, 60);
    else x.drawImage(image, 0, 0, 64, 64);
    return await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("No picture"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}
