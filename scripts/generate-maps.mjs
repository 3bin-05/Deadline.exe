import fs from 'node:fs';
import path from 'node:path';

const MAPS_DIR = path.resolve(process.cwd(), 'public', 'assets', 'maps');
fs.mkdirSync(MAPS_DIR, { recursive: true });

function makeTiledMap({ width, height, tilesetName, imageWidth, imageHeight, tileCount, layers }) {
  return {
    compressionlevel: -1,
    height,
    infinite: false,
    layers: layers.map((l, idx) => ({
      data: l.data,
      height,
      id: idx + 1,
      name: l.name,
      opacity: 1,
      type: 'tilelayer',
      visible: true,
      width,
      x: 0,
      y: 0,
    })),
    nextlayerid: layers.length + 1,
    nextobjectid: 1,
    orientation: 'orthogonal',
    renderorder: 'right-down',
    tiledversion: '1.10.2',
    tileheight: 32,
    tilesets: [
      {
        columns: 8,
        firstgid: 1,
        image: `../tilesets/${tilesetName}.png`,
        imageheight: imageHeight,
        imagewidth: imageWidth,
        margin: 0,
        name: tilesetName,
        spacing: 0,
        tilecount: tileCount,
        tileheight: 32,
        tilewidth: 32,
      },
    ],
    tilewidth: 32,
    type: 'map',
    version: '1.10',
    width,
  };
}

function emptyGrid(w, h, fill = 0) {
  return new Array(w * h).fill(fill);
}

function setTile(grid, w, x, y, tileId) {
  grid[y * w + x] = tileId;
}

function fillRect(grid, w, x0, y0, rw, rh, tileId) {
  for (let y = y0; y < y0 + rh; y++) {
    for (let x = x0; x < x0 + rw; x++) {
      setTile(grid, w, x, y, tileId);
    }
  }
}

function generateBedroom() {
  const w = 16;
  const h = 12;
  const ground = emptyGrid(w, h, 1); // wood floor
  const walls = emptyGrid(w, h, 0);
  const furniture = emptyGrid(w, h, 0);

  // Coir rug in center
  fillRect(ground, w, 5, 5, 6, 4, 3);
  // Exit mat near bottom door
  setTile(ground, w, 8, 10, 27);

  // Perimeter walls
  for (let x = 0; x < w; x++) {
    setTile(walls, w, x, 0, 4); // top wall cap
    setTile(walls, w, x, 1, 5); // plaster wall face
    setTile(walls, w, x, h - 1, 4); // bottom wall
  }
  for (let y = 0; y < h; y++) {
    setTile(walls, w, 0, y, 4);
    setTile(walls, w, w - 1, y, 4);
  }

  // Windows & Clock on north wall
  setTile(walls, w, 4, 1, 6);
  setTile(walls, w, 5, 1, 6);
  setTile(walls, w, 8, 1, 16); // wall clock
  setTile(walls, w, 11, 1, 6);

  // Door on south wall (tile 7) - walkable exit trigger at (8, 11) -> placed in furniture/walls as visual door, player steps on (8, 10)
  setTile(walls, w, 8, h - 1, 7);

  // Furniture (collidable)
  // Bed at top-left (2,2) & (2,3)
  setTile(furniture, w, 2, 2, 9);
  setTile(furniture, w, 2, 3, 10);
  // Study desk at (5,2) & Laptop desk at (7,2)
  setTile(furniture, w, 5, 2, 11);
  setTile(furniture, w, 7, 2, 12);
  // Bookshelf at (10,2) & (11,2)
  setTile(furniture, w, 10, 2, 13);
  setTile(furniture, w, 11, 2, 13);
  // Wardrobe at (13,2)
  setTile(furniture, w, 13, 2, 14);
  // Potted tropical plants in corners
  setTile(furniture, w, 1, 9, 15);
  setTile(furniture, w, 14, 9, 15);
  // Study chair / stool near desks
  setTile(furniture, w, 13, 6, 26);

  const map = makeTiledMap({
    width: w,
    height: h,
    tilesetName: 'interior_tiles',
    imageWidth: 256,
    imageHeight: 128,
    tileCount: 32,
    layers: [
      { name: 'ground', data: ground },
      { name: 'walls', data: walls },
      { name: 'furniture', data: furniture },
    ],
  });

  fs.writeFileSync(path.join(MAPS_DIR, 'bedroom.json'), JSON.stringify(map, null, 2));
}

generateBedroom();
console.log('Generated Tiled JSON maps in public/assets/maps/');
