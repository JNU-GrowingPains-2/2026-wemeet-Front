// 정식 버전 미리보기 그림. 예시 사진(photo), 그 사진으로 그린 캐릭터(character), 그 캐릭터가 주인공인
// 동화 한 장면(book)을 src/assets/preview/ 에 webp 로 넣는다. 없으면 기본 캐릭터 그림을 대신 보여 준다.
const files = import.meta.glob<string>("./preview/*.{webp,jpg,png}", { eager: true, import: "default" });
const byName = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split("/").pop()!.replace(/\.(webp|jpg|png)$/, ""), url]),
);

export const previewArt: { photo?: string; character?: string; book?: string } = {
  photo: byName["photo"],
  character: byName["character"],
  book: byName["book"],
};
