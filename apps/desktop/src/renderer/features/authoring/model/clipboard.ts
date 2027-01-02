export type Pasted = { files: readonly File[]; text: string };

const TEXT = "text/plain";
const PASTED_NAME = "image.png";
const PICTURE_NAME = /^[^\t\r\n]+\.(png|jpe?g|gif|webp|svg)$/i;

export async function readClipboard(): Promise<Pasted> {
  const items = await navigator.clipboard.read();
  const blobs = (isWanted: (type: string) => boolean) =>
    Promise.all(
      items.flatMap((item) => {
        const type = item.types.find(isWanted);
        return type ? item.getType(type) : [];
      }),
    );
  const [pictures, texts] = await Promise.all([blobs(isPicture), blobs((type) => type === TEXT)]);
  const text = (await Promise.all(texts.map((blob) => blob.text()))).join("\n");
  const name = PICTURE_NAME.exec(text.trim())?.[0] ?? PASTED_NAME;
  return { files: pictures.map((blob) => new File([blob], name, { type: blob.type })), text };
}

// A spreadsheet copies a picture of its cells too, and a file's name comes with the file.
export function picturesIn({ files, text }: Pasted): File[] {
  const names = files.map(({ name }) => name);
  const isOnlyNames = text
    .split(/[\r\n]+/)
    .every((line) => line.trim() === "" || names.includes(line.trim()));
  return isOnlyNames ? files.filter(({ type }) => isPicture(type)) : [];
}

function isPicture(type: string): boolean {
  return type.startsWith("image/");
}
