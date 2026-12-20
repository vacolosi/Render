import { engine } from "./engine.js";
import { template, props, item, base, shapes } from "./worlds.js";
window.debug = async (k) => {
  const d = template(k);
  await api.sync(d);
  api.view(d.view);
  api.grid.visible = false;
  api.draw();
  api.render();
};
window.thumbs = async (k) => {
  const d = base();
  d.nodes = [item(k)];
  d.env.sky = "#363b44";
  await api.sync(d);
  api.grid.visible = false;
  api.view({ eye: [1.5, 1, 2], aim: [0, 0.4, 0], fov: 42 });
  api.focus(d.nodes[0].id);
  api.render();
};
engine(document.body).then((e) => {
  window.api = e;
  window.list = Object.keys({ ...props, ...shapes });
});
