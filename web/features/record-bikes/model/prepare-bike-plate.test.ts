import { expect, it } from 'vitest';
import { findBikePlates } from './prepare-bike-plate';

it('locates the corners of a tilted plate with dark lettering', () => {
  const width = 240;
  const height = 300;
  const data = new Uint8ClampedArray(width * height * 4);
  const corners = [
    { x: 90, y: 80 },
    { x: 168, y: 108 },
    { x: 144, y: 171 },
    { x: 60, y: 144 },
  ];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const onPlate = corners.every((a, i) => {
        const b = corners[(i + 1) % corners.length];
        return (b.x - a.x) * (y - a.y) >= (b.y - a.y) * (x - a.x);
      });
      const lettering = x % 20 < 5 && y > 114 && y < 132;
      const background = x < 36 && y < 250 ? 210 : 45;
      const value = onPlate && !lettering ? 245 : background;
      data.set([value, value, value, 255], (y * width + x) * 4);
    }
  }

  const [plate] = findBikePlates({ width, height, data, colorSpace: 'srgb' });
  expect(plate?.corners).toEqual(corners);
});
