type Point = { x: number; y: number };
type Corners = [Point, Point, Point, Point];
type Plate = { corners: Corners; score: number };

function brightness(pixels: Uint8ClampedArray, index: number) {
  const offset = index * 4;
  return Math.round(
    (pixels[offset] + 2 * pixels[offset + 1] + pixels[offset + 2]) / 4,
  );
}

export function findBikePlates(image: ImageData) {
  const { data, width, height } = image;
  const luminance = new Uint8Array(width * height);
  for (let i = 0; i < luminance.length; i++) {
    luminance[i] = brightness(data, i);
  }
  const queue = new Int32Array(luminance.length);
  const plates: Plate[] = [];

  // The plastic around a plate can be brighter than parts of the plate in
  // uneven light. Look for its outline at several brightness levels.
  for (const threshold of [192, 160, 224]) {
    const visited = new Uint8Array(luminance.length);
    for (let start = 0; start < luminance.length; start++) {
      if (visited[start] || luminance[start] < threshold) continue;

      const first = { x: start % width, y: Math.floor(start / width) };
      let [topLeft, topRight, bottomRight, bottomLeft] = [
        first,
        first,
        first,
        first,
      ];
      let count = 0;
      function enqueue(index: number) {
        if (visited[index] || luminance[index] < threshold) return;
        visited[index] = 1;
        queue[count++] = index;
      }

      enqueue(start);
      for (let i = 0; i < count; i++) {
        const index = queue[i];
        const x = index % width;
        const y = Math.floor(index / width);
        if (x + y < topLeft.x + topLeft.y) topLeft = { x, y };
        if (x - y > topRight.x - topRight.y) topRight = { x, y };
        if (x + y > bottomRight.x + bottomRight.y) bottomRight = { x, y };
        if (x - y < bottomLeft.x - bottomLeft.y) bottomLeft = { x, y };
        if (x > 0) enqueue(index - 1);
        if (x < width - 1) enqueue(index + 1);
        if (y > 0) enqueue(index - width);
        if (y < height - 1) enqueue(index + width);
      }

      const corners: Corners = [topLeft, topRight, bottomRight, bottomLeft];
      const score = scorePlate(corners, count, width, height);
      if (score > 0) plates.push({ corners, score });
    }
  }
  return plates.sort((a, b) => b.score - a.score).slice(0, 3);
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function scorePlate(
  corners: Corners,
  count: number,
  width: number,
  height: number,
) {
  const [tl, tr, br, bl] = corners;
  const top = distance(tl, tr);
  const bottom = distance(bl, br);
  const left = distance(tl, bl);
  const right = distance(tr, br);
  const aspect = (top + bottom) / (left + right);
  if (
    Math.min(top, bottom, left, right) < 20 ||
    aspect < 0.65 ||
    aspect > 2.1 ||
    Math.min(top, bottom) < Math.max(top, bottom) * 0.55 ||
    Math.min(left, right) < Math.max(left, right) * 0.55 ||
    corners.some(
      ({ x, y }) => x <= 0 || y <= 0 || x >= width - 1 || y >= height - 1,
    )
  ) {
    return 0;
  }
  const area =
    Math.abs((br.x - tl.x) * (bl.y - tr.y) - (br.y - tl.y) * (bl.x - tr.x)) / 2;
  const fill = count / area;
  if (fill < 0.55 || fill > 1 || area > width * height * 0.35) return 0;

  const centerX = (tl.x + tr.x + br.x + bl.x) / (4 * width);
  const centerY = (tl.y + tr.y + br.y + bl.y) / (4 * height);
  return (
    (Math.sqrt(area) * fill) /
    (1 + 4 * Math.hypot(centerX - 0.5, centerY - 0.5))
  );
}

export function* prepareBikePlates(photo: HTMLCanvasElement) {
  const original = photo.getContext('2d');
  if (!original) return;
  const canvas = photo.ownerDocument.createElement('canvas');
  const scale = Math.min(1, 640 / Math.max(photo.width, photo.height));
  canvas.width = Math.round(photo.width * scale);
  canvas.height = Math.round(photo.height * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return;
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const plates = findBikePlates(
    context.getImageData(0, 0, canvas.width, canvas.height),
  );
  if (!plates.length) return;
  const source = original.getImageData(0, 0, photo.width, photo.height);

  for (const { corners } of plates) {
    const fullSize = corners.map(({ x, y }) => ({
      x: (x * photo.width) / canvas.width,
      y: (y * photo.height) / canvas.height,
    })) as Corners;
    yield* rectifyPlate(photo.ownerDocument, source, fullSize);
  }
}

function* rectifyPlate(
  document: Document,
  source: ImageData,
  [tl, tr, br, bl]: Corners,
) {
  const width = 320;
  const height = 254;
  const padding = 16;
  const canvas = document.createElement('canvas');
  canvas.width = width + 2 * padding;
  canvas.height = height + 2 * padding;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
  const pixels = context.createImageData(width, height);

  // Map the rectangular output to the four corners in the original frame.
  const dx = tl.x - tr.x + br.x - bl.x;
  const dy = tl.y - tr.y + br.y - bl.y;
  const determinant =
    (tr.x - br.x) * (bl.y - br.y) - (bl.x - br.x) * (tr.y - br.y);
  if (determinant === 0) return;
  const g = (dx * (bl.y - br.y) - dy * (bl.x - br.x)) / determinant;
  const h = ((tr.x - br.x) * dy - (tr.y - br.y) * dx) / determinant;

  function sample(inset: number) {
    const histogram = new Uint32Array(256);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const u = inset + ((1 - 2 * inset) * x) / (width - 1);
        const v = inset + ((1 - 2 * inset) * y) / (height - 1);
        const w = 1 + g * u + h * v;
        const sourceX =
          (tl.x + ((1 + g) * tr.x - tl.x) * u + ((1 + h) * bl.x - tl.x) * v) /
          w;
        const sourceY =
          (tl.y + ((1 + g) * tr.y - tl.y) * u + ((1 + h) * bl.y - tl.y) * v) /
          w;
        const value = brightness(
          source.data,
          Math.round(sourceY) * source.width + Math.round(sourceX),
        );
        const index = (y * width + x) * 4;
        pixels.data[index] = value;
        pixels.data[index + 1] = value;
        pixels.data[index + 2] = value;
        pixels.data[index + 3] = 255;
        histogram[value]++;
      }
    }
    return histogram;
  }

  sample(0.025);
  context.putImageData(pixels, padding, padding);
  yield canvas;

  // Remove more of the rim and retain light pixels around blurred edges.
  const histogram = sample(0.05);
  const threshold = 0.9 * otsuThreshold(histogram, width * height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = pixels.data[i] <= threshold ? 0 : 255;
    pixels.data[i] = value;
    pixels.data[i + 1] = value;
    pixels.data[i + 2] = value;
  }
  context.putImageData(pixels, padding, padding);
  yield canvas;
}

// Otsu's method picks the split with the largest separation between dark and
// light pixels, adapting to the exposure of the plate instead of the frame.
function otsuThreshold(histogram: Uint32Array, total: number) {
  const sum = histogram.reduce((acc, count, value) => acc + count * value, 0);
  let darkCount = 0;
  let darkSum = 0;
  let bestSeparation = 0;
  let threshold = 0;
  for (let value = 0; value < 255; value++) {
    darkCount += histogram[value];
    darkSum += value * histogram[value];
    const lightCount = total - darkCount;
    if (!darkCount || !lightCount) continue;
    const difference = darkSum / darkCount - (sum - darkSum) / lightCount;
    const separation = darkCount * lightCount * difference ** 2;
    if (separation > bestSeparation) {
      bestSeparation = separation;
      threshold = value;
    }
  }
  return threshold;
}
