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
  if (x < 0 || y < 0) return;
  const idx = y * w + x;
  if (idx >= 0 && idx < grid.length) grid[idx] = tileId;
}

function fillRect(grid, w, x0, y0, rw, rh, tileId) {
  for (let y = y0; y < y0 + rh; y++) {
    for (let x = x0; x < x0 + rw; x++) {
      setTile(grid, w, x, y, tileId);
    }
  }
}

function saveMap(name, data) {
  fs.writeFileSync(path.join(MAPS_DIR, `${name}.json`), JSON.stringify(data, null, 2));
}

function generateBedroom() {
  const w = 16;
  const h = 12;
  const ground = emptyGrid(w, h, 1);
  const walls = emptyGrid(w, h, 0);
  const furniture = emptyGrid(w, h, 0);

  fillRect(ground, w, 5, 5, 6, 4, 3);
  setTile(ground, w, 8, 10, 27);

  for (let x = 0; x < w; x++) {
    setTile(walls, w, x, 0, 4);
    setTile(walls, w, x, 1, 5);
    setTile(walls, w, x, h - 1, 4);
  }
  for (let y = 0; y < h; y++) {
    setTile(walls, w, 0, y, 4);
    setTile(walls, w, w - 1, y, 4);
  }

  setTile(walls, w, 4, 1, 6);
  setTile(walls, w, 5, 1, 6);
  setTile(walls, w, 8, 1, 16);
  setTile(walls, w, 11, 1, 6);
  setTile(walls, w, 8, h - 1, 7);

  setTile(furniture, w, 2, 2, 9);
  setTile(furniture, w, 2, 3, 10);
  setTile(furniture, w, 5, 2, 11);
  setTile(furniture, w, 7, 2, 12);
  setTile(furniture, w, 10, 2, 13);
  setTile(furniture, w, 11, 2, 13);
  setTile(furniture, w, 13, 2, 14);
  setTile(furniture, w, 1, 9, 15);
  setTile(furniture, w, 14, 9, 15);
  setTile(furniture, w, 13, 6, 26);

  saveMap(
    'bedroom',
    makeTiledMap({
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
    })
  );
}

function generateClassroom() {
  const w = 16;
  const h = 12;
  const ground = emptyGrid(w, h, 8); // checkered floor
  const walls = emptyGrid(w, h, 0);
  const furniture = emptyGrid(w, h, 0);

  setTile(ground, w, 8, 10, 27);

  for (let x = 0; x < w; x++) {
    setTile(walls, w, x, 0, 4);
    setTile(walls, w, x, 1, 5);
    setTile(walls, w, x, h - 1, 4);
  }
  for (let y = 0; y < h; y++) {
    setTile(walls, w, 0, y, 4);
    setTile(walls, w, w - 1, y, 4);
  }

  // Blackboard + windows + clock
  setTile(walls, w, 6, 1, 18);
  setTile(walls, w, 7, 1, 19);
  setTile(walls, w, 3, 1, 6);
  setTile(walls, w, 11, 1, 6);
  setTile(walls, w, 13, 1, 16);
  setTile(walls, w, 8, h - 1, 7);

  // Teacher podium
  setTile(furniture, w, 8, 3, 20);
  // Student desks (3 rows x 3 columns with clear aisles)
  for (const ry of [5, 7, 9]) {
    for (const cx of [3, 6, 10, 12]) {
      setTile(furniture, w, cx, ry, 17);
    }
  }
  // Bookshelf & potted plant
  setTile(furniture, w, 1, 2, 13);
  setTile(furniture, w, 14, 2, 15);

  saveMap(
    'classroom',
    makeTiledMap({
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
    })
  );
}

function generateLibrary() {
  const w = 16;
  const h = 12;
  const ground = emptyGrid(w, h, 2); // darker hardwood floor
  const walls = emptyGrid(w, h, 0);
  const furniture = emptyGrid(w, h, 0);

  fillRect(ground, w, 5, 5, 6, 4, 3);
  setTile(ground, w, 8, 10, 27);

  for (let x = 0; x < w; x++) {
    setTile(walls, w, x, 0, 4);
    setTile(walls, w, x, 1, 5);
    setTile(walls, w, x, h - 1, 4);
  }
  for (let y = 0; y < h; y++) {
    setTile(walls, w, 0, y, 4);
    setTile(walls, w, w - 1, y, 4);
  }

  setTile(walls, w, 4, 1, 6);
  setTile(walls, w, 8, 1, 16);
  setTile(walls, w, 11, 1, 6);
  setTile(walls, w, 8, h - 1, 7);

  // North bookshelves
  for (const bx of [2, 3, 5, 6, 10, 11, 13]) {
    setTile(furniture, w, bx, 2, 13);
  }
  // Computer terminals on left
  setTile(furniture, w, 2, 5, 21);
  setTile(furniture, w, 2, 7, 21);
  // Quiet study tables in center/right
  setTile(furniture, w, 6, 6, 22);
  setTile(furniture, w, 9, 6, 22);
  setTile(furniture, w, 12, 6, 22);
  setTile(furniture, w, 12, 8, 22);
  // Indoor plants
  setTile(furniture, w, 1, 9, 15);
  setTile(furniture, w, 14, 9, 15);

  saveMap(
    'library',
    makeTiledMap({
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
    })
  );
}

function generateCafeteria() {
  const w = 16;
  const h = 12;
  const ground = emptyGrid(w, h, 8);
  const walls = emptyGrid(w, h, 0);
  const furniture = emptyGrid(w, h, 0);

  setTile(ground, w, 8, 10, 27);

  for (let x = 0; x < w; x++) {
    setTile(walls, w, x, 0, 4);
    setTile(walls, w, x, 1, 5);
    setTile(walls, w, x, h - 1, 4);
  }
  for (let y = 0; y < h; y++) {
    setTile(walls, w, 0, y, 4);
    setTile(walls, w, w - 1, y, 4);
  }

  setTile(walls, w, 3, 1, 6);
  setTile(walls, w, 8, 1, 16);
  setTile(walls, w, 12, 1, 6);
  setTile(walls, w, 8, h - 1, 7);

  // Food counter along north-center
  setTile(furniture, w, 5, 3, 23);
  setTile(furniture, w, 6, 3, 24);
  setTile(furniture, w, 7, 3, 23);
  setTile(furniture, w, 8, 3, 24);

  // Dining tables
  for (const tx of [3, 11]) {
    for (const ty of [6, 8]) {
      setTile(furniture, w, tx, ty, 25);
      setTile(furniture, w, tx + 1, ty, 26);
    }
  }
  setTile(furniture, w, 1, 9, 15);
  setTile(furniture, w, 14, 9, 15);

  saveMap(
    'cafeteria',
    makeTiledMap({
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
    })
  );
}

function generateCampus() {
  const w = 26;
  const h = 18;
  const ground = emptyGrid(w, h, 1); // monsoon grass
  const walls = emptyGrid(w, h, 0); // compound walls & buildings
  const furniture = emptyGrid(w, h, 0); // trees, benches, noticeboard

  // Scatter wildflowers
  for (const [fx, fy] of [
    [3, 8],
    [7, 13],
    [13, 14],
    [19, 8],
    [22, 14],
    [11, 7],
  ]) {
    setTile(ground, w, fx, fy, 2);
  }

  // Laterite stone walkways connecting everything cleanly
  fillRect(ground, w, 4, 8, 18, 2, 3); // main horizontal promenade
  fillRect(ground, w, 5, 5, 2, 4, 3); // Classroom path
  fillRect(ground, w, 13, 5, 2, 4, 3); // Library path
  fillRect(ground, w, 20, 5, 2, 4, 3); // Cafeteria path
  fillRect(ground, w, 12, 9, 2, 7, 3); // Central path south
  fillRect(ground, w, 4, 14, 9, 2, 3); // Hostel / Bus stop path
  // Monsoon puddles
  setTile(ground, w, 9, 8, 14);
  setTile(ground, w, 17, 9, 14);

  // Outer compound brick wall
  for (let x = 0; x < w; x++) {
    setTile(walls, w, x, 0, 4);
    setTile(walls, w, x, h - 1, 4);
  }
  for (let y = 0; y < h; y++) {
    setTile(walls, w, 0, y, 4);
    setTile(walls, w, w - 1, y, 4);
  }

  // Building 1: Classroom Hall (x: 3..8, y: 2..4) door at (5, 4)
  fillRect(walls, w, 3, 2, 6, 2, 5);
  fillRect(walls, w, 3, 4, 6, 1, 6);
  setTile(walls, w, 5, 4, 7);

  // Building 2: Central Library (x: 11..16, y: 2..4) door at (13, 4)
  fillRect(walls, w, 11, 2, 6, 2, 5);
  fillRect(walls, w, 11, 4, 6, 1, 6);
  setTile(walls, w, 13, 4, 7);

  // Building 3: Cafeteria (x: 18..23, y: 2..4) door at (20, 4)
  fillRect(walls, w, 18, 2, 6, 2, 5);
  fillRect(walls, w, 18, 4, 6, 1, 6);
  setTile(walls, w, 20, 4, 7);

  // Noticeboard & Benches in courtyard
  setTile(furniture, w, 10, 10, 12); // Noticeboard
  setTile(furniture, w, 8, 11, 11); // Bench left
  setTile(furniture, w, 16, 11, 11); // Bench right

  // Hostel / Bus Stop Gate sign at (3, 14)
  setTile(furniture, w, 3, 14, 13);

  // Coconut palms & Gulmohar blossom trees
  const palms = [
    [2, 6],
    [10, 6],
    [17, 6],
    [24, 6],
    [2, 12],
    [23, 13],
  ];
  for (const [px, py] of palms) {
    setTile(furniture, w, px, py - 1, 9);
    setTile(furniture, w, px, py, 8);
  }
  const gulmohars = [
    [6, 12],
    [19, 12],
    [15, 15],
  ];
  for (const [gx, gy] of gulmohars) {
    setTile(furniture, w, gx, gy, 10);
  }

  saveMap(
    'campus',
    makeTiledMap({
      width: w,
      height: h,
      tilesetName: 'campus_tiles',
      imageWidth: 256,
      imageHeight: 96,
      tileCount: 24,
      layers: [
        { name: 'ground', data: ground },
        { name: 'walls', data: walls },
        { name: 'furniture', data: furniture },
      ],
    })
  );
}

generateBedroom();
generateClassroom();
generateLibrary();
generateCafeteria();
generateCampus();
console.log('Generated all 5 Tiled JSON maps in public/assets/maps/');
