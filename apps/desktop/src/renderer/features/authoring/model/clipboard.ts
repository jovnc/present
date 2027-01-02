export type Pasted = { files: readonly File[]; text: string };

const TEXT = "text/plain";
const PASTED_NAME = "image.png";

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
  return {
    files: pictures.map((blob) => new File([blob], PASTED_NAME, { type: blob.type })),
    text: (await Promise.all(texts.map((blob) => blob.text()))).join("\n"),
  };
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
