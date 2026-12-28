// A quick start can be faster than the download of the map. The transport
// waits for the ground, but never longer than the given limit.
export function mapReady(src, limit = 8000) {
  const state = { done: false };
  const finish = () => { state.done = true; };
  const image = new Image();
  image.onload = image.onerror = finish;
  image.src = src;
  image.decode?.().then(finish, () => {});
  setTimeout(finish, limit);
  return state;
}

// The map is a layer of its own. Moving it is left to the compositor, while a
// changing background position would repaint the whole field for each picture.
const layers = new WeakMap();
export function showGround(stage, mission) {
  let layer = layers.get(stage);
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'ground';
    layer.style.cssText = 'position:absolute;inset:auto 0 0;visibility:visible;background-size:100% 100%';
    stage.prepend(layer);
    layers.set(stage, layer);
  }
  layer.style.height = (mission.assault?.terrain || 800) / 8 + '%';
  layer.style.willChange = mission.assault ? 'transform' : 'auto';
  layer.style.transform = '';
  layer.style.backgroundImage = 'url(' + mission.map + ')';
}
export function moveGround(stage, share) {
  const layer = layers.get(stage), shift = 'translateY(' + (share * 100).toFixed(4) + '%)';
  if (layer && layer.style.transform !== shift) layer.style.transform = shift;
}
