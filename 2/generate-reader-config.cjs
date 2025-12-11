/**
 * Generate readerConfig with audio players for FlipHTML5
 * Based on 1/ebook implementation
 */

const fs = require('fs');
const path = require('path');

const ebookPath = path.join(__dirname, 'ebook');
const audioConfigPath = path.join(ebookPath, 'files/editor/files/audio-config.json');
const outputPath = path.join(ebookPath, 'files/editor/files/config.js');

// audio-config.json 로드
const audioConfig = JSON.parse(fs.readFileSync(audioConfigPath, 'utf8'));

// 페이지 수 확인 (htmlConfig에서)
const htmlConfigPath = path.join(ebookPath, 'javascript/config.js');
const htmlConfigContent = fs.readFileSync(htmlConfigPath, 'utf8');
const htmlConfigMatch = htmlConfigContent.match(/var htmlConfig = (\{[\s\S]*\})/);
let pageCount = 152; // 기본값

if (htmlConfigMatch) {
  try {
    const htmlConfig = JSON.parse(htmlConfigMatch[1]);
    if (htmlConfig.fliphtml5_pages) {
      pageCount = htmlConfig.fliphtml5_pages.length;
    }
  } catch (e) {
    console.log('htmlConfig 파싱 실패, 기본값 사용:', pageCount);
  }
}

console.log('총 페이지 수:', pageCount);
console.log('오디오 매핑 수:', audioConfig.mappings.length);

// pluginMusic 아이템 생성 함수
function createPluginMusicItem(mapping, config, pageIndex) {
  const style = mapping.position === 'cover' ? config.coverPlayerStyle : config.playerStyle;
  const uniqueId = `audio_${pageIndex + 1}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  return {
    animations: {
      in: {
        duration: 1, delay: 0, name: "항상 표시", animeKey: "alwaysIn", isAlways: true,
        ease: "", easeFn: "", type: "basic",
        props: [{ immediateRender: true, runBackwards: true, css: {} }],
        advanced: {}, isHoverBorder: false, easeType: "", noFaded: false,
        defaultCutomEase: "", defaultDuration: "", limitVersion: 0, handId: -999
      },
      middle: [],
      out: {
        duration: 1, delay: 0.4, name: "항상 표시", animeKey: "alwaysIn", isAlways: true,
        ease: "", easeFn: "", type: "basic",
        props: [{ timePercent: 1 }],
        advanced: {}, isHoverBorder: false, easeType: "", noFaded: false,
        defaultCutomEase: "", defaultDuration: "", limitVersion: 0, handId: -999
      }
    },
    animationFiles: {},
    trackItemToEdit: false,
    actionList: [],
    showOrHideTriggerType: 0,
    hiddenClickable: false,
    isAsyncItem: false,
    customPage: "",
    isAsyncGroupItem: false,
    isShowSizePosition: false,
    isXZSceneMaterial: false,
    productAttributes: "",
    id: uniqueId,
    resourceId: "",
    style: {
      opacity: 1,
      left: style.left,
      top: style.top,
      width: style.width,
      height: style.height
    },
    type: "pluginMusic",
    name: "오디오",
    isPauseOtherVideoWhenPlay: false,
    musicList: [{
      url: "",
      name: mapping.originalName,
      isNewFile: false,
      fileName: mapping.hashFileName
    }],
    fileName: "",
    skinId: config.skinId,
    playFromPage: mapping.targetPage,
    playToPage: mapping.targetPage,
    skin1OriginColorObj: {
      isSelectColor: false, progressTrackColor: "#e5e9f2", progressColor: "#20a0ff",
      buttonBackgroundColor: "#44B986", playAndPauseIconColor: "#ffffff"
    },
    skin1ColorObj: {
      isSelectColor: false, progressTrackColor: "#e5e9f2", progressColor: "#20a0ff",
      buttonBackgroundColor: "#44B986", playAndPauseIconColor: "#ffffff"
    },
    skin0OriginColorObj: {
      isSelectColor: false, controlIconColor: "#081A2E", buttonBackgroundColor: "#f5f5f5",
      progressRunwayColor: "#44b986"
    },
    skin0ColorObj: {
      isSelectColor: false, controlIconColor: "#081A2E", buttonBackgroundColor: "#f5f5f5",
      progressRunwayColor: "#44b986"
    },
    createTime: Date.now(),
    update: { progressBar: [{ progressBarSize: "1685429337651" }] },
    qrcodeGap: 15,
    isMusicQRCodeImg: false,
    qrcodeForeground: "rgba(0, 0, 0, 1)",
    qrcodeBackground: "rgba(255, 255, 255, 1)",
    playInSequence: false,
    musicScale: { x: 0.478832292773459, y: 0.47883229277345896 },
    isSingleControl: false,
    controlSize: { singleW: 50, singleH: 50, multipleW: 146, multipleH: 50 },
    controlColorList: [
      { hasGradient: true, gradient: {}, color: "#fff", id: 0 },
      { hasGradient: false, gradient: {}, color: "#e1e1e1", id: 1 },
      { hasGradient: false, gradient: {}, color: "#21282D", id: 2 },
      { hasGradient: false, gradient: {}, color: "#999", id: 3 },
      { hasGradient: true, gradient: {}, color: "#fff", id: 4 },
      { hasGradient: true, gradient: {}, color: "#D9D9D9", id: 5 },
      { hasGradient: true, gradient: {}, color: "#21282D", type: "progress", id: 6 },
      { hasGradient: true, gradient: {}, color: "#fff", type: "volumeBg", id: 7 },
      { hasGradient: true, gradient: {}, color: "#D9D9D9", type: "volumeBar", id: 8 },
      { hasGradient: true, gradient: {}, color: "#21282D", type: "volumeSlider", id: 9 }
    ],
    originalPathWidth: 205,
    originalPathHeight: 31,
    musicTotalTime: mapping.duration
  };
}

// 페이지별 오디오 매핑 생성
const pageAudioMap = {};
audioConfig.mappings.forEach(mapping => {
  const pageIndex = mapping.targetPage - 1;
  if (!pageAudioMap[pageIndex]) {
    pageAudioMap[pageIndex] = [];
  }
  pageAudioMap[pageIndex].push(mapping);
});

// readerConfig 생성
const pages = [];
for (let i = 0; i < pageCount; i++) {
  const pageNum = i + 1;
  const page = {
    items: [],
    subtitle: { isEnable: false, items: [] },
    totalTime: 1,
    stayTotalTime: 0,
    pageId: `page_${pageNum}_${Date.now()}`,
    backgroundImage: `../../files/page/${pageNum}.png`,
    previewImg: "",
    backgroundSvgImage: "",
    thumbImg: `../../files/thumb/${pageNum}.png`,
    pageColor: "#F7F8FA",
    isHasPageColor: false,
    originMapIndex: pageNum,
    bmtMapIndex: -1,
    olsMapIndex: -1,
    assistantMapIndex: -1,
    fh5MapIndex: i,
    searchMapIndex: i,
    pageBgType: "",
    create2AiTaskId: "",
    create2AiStauts: "none",
    inverseMapIndex: i
  };

  // 해당 페이지에 오디오가 있으면 추가
  if (pageAudioMap[i]) {
    pageAudioMap[i].forEach(mapping => {
      const pluginMusic = createPluginMusicItem(mapping, audioConfig, i);
      page.items.push(pluginMusic);
    });
  }

  pages.push(page);
}

// readerConfig 객체
const readerConfig = {
  pageConfig: {
    pageWidth: 603,
    pageHeight: 825,
    BGMInfo: [],
    watermarkInfo: { isShowMark: false, watermarks: [] },
    isDoubleEditor: false
  },
  pages: pages
};

// config.js 파일 작성
const output = `var readerConfig = ${JSON.stringify(readerConfig)}\n`;
fs.writeFileSync(outputPath, output, 'utf8');

console.log('readerConfig 생성 완료:', outputPath);
console.log('오디오 플레이어가 추가된 페이지 수:', Object.keys(pageAudioMap).length);
