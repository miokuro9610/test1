/*
  Instagram投稿向け p5.js モーショングラフィック
  - 1080 x 1080
  - 青背景 / 白い自作A（フォント不使用）
  - Aの輪郭が水面のようにゆっくり波打つ
  - 10秒で自然にループ（30fps）
  - PNG連番書き出しを想定した構成
*/

const CANVAS_SIZE = 1080;
const FPS = 30;
const LOOP_SECONDS = 10;
const TOTAL_FRAMES = FPS * LOOP_SECONDS;

// ===== 見た目調整ポイント =====
const BG_COLOR = "#0000FF"; // 背景色を変える
const A_COLOR = "#FFFFFF"; // 文字色を変える
const LETTER_SCALE = 0.62; // 文字サイズを変える（0.4〜0.8目安）
const STROKE_WIDTH = 52; // Aの線の太さを変える
const WAVE_STRENGTH = 10; // 波の強さ（振幅）を変える
const WAVE_SPEED = 1.0; // 波の速さを変える（ループ内での進行係数）
const WAVE_FREQ = 6.0; // 波の細かさ（周波数）を変える
const DETAIL_POINTS = 70; // 線分の分割数（大きいほど滑らか）

// ===== 書き出し調整ポイント =====
const ENABLE_ZIP_EXPORT = true; // trueで「連番PNGを1つのZIP」で保存
const EXPORT_PREFIX = "a_wave_"; // 画像名プレフィックス
const ZIP_FILENAME = "a_wave_png_sequence.zip"; // ZIP名

// Aのベース形状（中心(0,0)のローカル座標）
let leftTop;
let apex;
let rightTop;
let crossbarLeft;
let crossbarRight;
let zip;
let isFinalizingZip = false;
let pendingBlobs = 0;

function setup() {
  createCanvas(CANVAS_SIZE, CANVAS_SIZE);
  pixelDensity(1); // PNG連番の画素安定化
  frameRate(FPS);
  strokeCap(PROJECT);
  strokeJoin(MITER);

  buildLetterGeometry();
  if (ENABLE_ZIP_EXPORT) {
    zip = new JSZip();
  }
}

function draw() {
  background(BG_COLOR);

  const playbackFrame = ENABLE_ZIP_EXPORT
    ? min(frameCount - 1, TOTAL_FRAMES - 1)
    : frameCount % TOTAL_FRAMES;
  const t = playbackFrame / TOTAL_FRAMES; // 0..1
  const phase = TWO_PI * t * WAVE_SPEED;

  push();
  translate(width * 0.5, height * 0.54);
  stroke(A_COLOR);
  strokeWeight(STROKE_WIDTH);
  noFill();

  // 外形（三角形の2辺）
  drawWavySegment(leftTop, apex, phase, 0.0);
  drawWavySegment(apex, rightTop, phase, 1.4);

  // 横棒
  drawWavySegment(crossbarLeft, crossbarRight, phase, 2.1);
  pop();

  // PNG連番をZIP化して1回で保存（必要時のみON）
  if (ENABLE_ZIP_EXPORT) {
    if (frameCount <= TOTAL_FRAMES) {
      captureFrameToZip(frameCount - 1);
    }

    if (frameCount > TOTAL_FRAMES && !isFinalizingZip) {
      isFinalizingZip = true;
      finalizeZipDownload();
    }
  }
}

function buildLetterGeometry() {
  const h = height * LETTER_SCALE;
  const halfBase = h * 0.33;
  const topY = -h * 0.5;
  const bottomY = h * 0.5;

  apex = createVector(0, topY);
  leftTop = createVector(-halfBase, bottomY);
  rightTop = createVector(halfBase, bottomY);

  const barY = topY + h * 0.56;
  const legInset = 0.145;
  crossbarLeft = pointOnSegment(leftTop, apex, legInset);
  crossbarRight = pointOnSegment(rightTop, apex, legInset);

  crossbarLeft.y = barY;
  crossbarRight.y = barY;
}

function pointOnSegment(a, b, u) {
  return createVector(lerp(a.x, b.x, u), lerp(a.y, b.y, u));
}

function drawWavySegment(p0, p1, phase, segmentOffset) {
  const dir = p5.Vector.sub(p1, p0);
  const len = dir.mag();
  const tangent = dir.copy().normalize();
  const normal = createVector(-tangent.y, tangent.x);

  beginShape();
  for (let i = 0; i <= DETAIL_POINTS; i++) {
    const u = i / DETAIL_POINTS;
    const base = p5.Vector.lerp(p0, p1, u);

    // sinベースなので1周期後に完全一致し、自然ループになる
    const wave =
      sin(TWO_PI * (u * WAVE_FREQ) + phase + segmentOffset) * WAVE_STRENGTH;

    const x = base.x + normal.x * wave;
    const y = base.y + normal.y * wave;
    vertex(x, y);
  }
  endShape();
}

function keyPressed() {
  // Sキーで静止画1枚を書き出し（プレビュー確認用）
  if (key === "s" || key === "S") {
    saveCanvas("a_wave_preview", "png");
  }
}

function captureFrameToZip(frameIndex) {
  const filename = `${EXPORT_PREFIX}${String(frameIndex).padStart(4, "0")}.png`;
  pendingBlobs++;

  canvas.toBlob((blob) => {
    if (blob) {
      zip.file(filename, blob);
    }
    pendingBlobs--;
  }, "image/png");
}

async function finalizeZipDownload() {
  // 非同期toBlobの完了待ち
  while (pendingBlobs > 0) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  const zipBlob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  saveAs(zipBlob, ZIP_FILENAME);
  noLoop();
}
