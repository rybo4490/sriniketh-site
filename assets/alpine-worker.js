// The main thread keeps handling interaction while C++ rebuilds the atmosphere.
const ready = fetch('alpine.wasm?v=49').then(r => {
  if (!r.ok) throw Error('Landscape unavailable');
  return r.arrayBuffer();
}).then(b => WebAssembly.instantiate(b, {})).then(w => w.instance.exports);
self.onmessage = async ({data}) => {
  try {
    const engine = await ready;
    const {w,h,light,grainOnly} = data;
    const layers = [];
    for (const kind of (grainOnly ? [3] : [0,1,2,4,5])) {
      const width = kind===5 ? 2400 : kind===4 ? 196 : kind===3 ? 512 : kind===0 ? Math.min(w,1280) : w;
      const height = kind===5 ? 400 : kind===4 ? 196 : kind===3 ? 320 : kind===0 ? Math.min(h,430) : h;
      const pointer = engine.render(width,height,kind,...light);
      if (!pointer) throw Error('Landscape dimensions');
      const buf = new Uint8ClampedArray(engine.memory.buffer,pointer,width*height*4);
      layers.push(await createImageBitmap(new ImageData(buf,width,height)));
    }
    self.postMessage({layers},layers);
  } catch (err) { self.postMessage({failed:true}); }
};
