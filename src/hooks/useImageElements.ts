import { useEffect, useState } from 'react';
import { loadImage } from '../lib/image';

export function useImageElements(urls: string[]): Array<HTMLImageElement | null> {
  const [images, setImages] = useState<Array<HTMLImageElement | null>>([]);
  const key = urls.join('|');

  useEffect(() => {
    let alive = true;
    Promise.all(
      urls.map((url) => (url ? loadImage(url).catch(() => null) : Promise.resolve(null))),
    ).then((loaded) => {
      if (alive) setImages(loaded);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return images;
}
