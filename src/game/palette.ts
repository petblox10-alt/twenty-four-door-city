export function scenePalette() {
 const style = getComputedStyle(document.documentElement);
 const canvas = document.createElement('canvas'); canvas.width=1; canvas.height=1;
 const context = canvas.getContext('2d', {willReadFrequently:true});
 const color = (key:string) => {
  const value = style.getPropertyValue(`--scene-${key}`).trim();
  if (!context) return value;
  context.fillStyle=value;context.fillRect(0,0,1,1);
  const pixel=context.getImageData(0,0,1,1).data;
  return `rgb(${pixel[0] ?? 0},${pixel[1] ?? 0},${pixel[2] ?? 0})`;
 };
  return {snow:color('snow'),stone:color('stone'),roof:color('roof'),wine:color('wine'),gold:color('gold'),wall:color('wall'),tree:color('tree'),water:color('water'),sky:color('sky'),blue:color('blue'),skin:color('skin'),copper:color('copper'),rose:color('rose'),mustard:color('mustard'),turquoise:color('turquoise'),stitch:color('stitch')};
}
export type Palette = ReturnType<typeof scenePalette>;
