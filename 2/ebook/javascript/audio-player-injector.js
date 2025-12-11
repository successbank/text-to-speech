/**
 * Audio Player Injector for FlipHTML5 Flipbook
 * - Loads audio-config.json and injects pluginMusic items into readerConfig
 * - Implements keyboard shortcut (number 1) for play/pause toggle
 *
 * @version 1.0
 */
(function() {
  'use strict';

  var audioConfig = null;
  var injected = false;

  // pluginMusic 템플릿 (기존 3p 오디오 플레이어 기반)
  function createPluginMusicItem(mapping, config) {
    var style = mapping.position === 'cover' ? config.coverPlayerStyle : config.playerStyle;
    var uniqueId = 'audio_injected_' + mapping.targetPage + '_' + Date.now();

    return {
      animations: {
        in: {
          duration: 1, delay: 0, name: '항상 표시', animeKey: 'alwaysIn', isAlways: true,
          ease: '', easeFn: '', type: 'basic',
          props: [{ immediateRender: true, runBackwards: true, css: {} }],
          advanced: {}, isHoverBorder: false, easeType: '', noFaded: false,
          defaultCutomEase: '', defaultDuration: '', limitVersion: 0, handId: -999
        },
        middle: [],
        out: {
          duration: 1, delay: 0.4, name: '항상 표시', animeKey: 'alwaysIn', isAlways: true,
          ease: '', easeFn: '', type: 'basic',
          props: [{ timePercent: 1 }],
          advanced: {}, isHoverBorder: false, easeType: '', noFaded: false,
          defaultCutomEase: '', defaultDuration: '', limitVersion: 0, handId: -999
        }
      },
      animationFiles: {},
      trackItemToEdit: false,
      actionList: [],
      showOrHideTriggerType: 0,
      hiddenClickable: false,
      isAsyncItem: false,
      customPage: '',
      isAsyncGroupItem: false,
      isShowSizePosition: false,
      isXZSceneMaterial: false,
      productAttributes: '',
      id: uniqueId,
      resourceId: '',
      style: {
        opacity: 1,
        left: style.left,
        top: style.top,
        width: style.width,
        height: style.height
      },
      type: 'pluginMusic',
      name: '오디오',
      isPauseOtherVideoWhenPlay: false,
      musicList: [{
        url: '',
        name: mapping.originalName,
        isNewFile: false,
        fileName: mapping.hashFileName
      }],
      fileName: '',
      skinId: config.skinId,
      playFromPage: mapping.targetPage,
      playToPage: mapping.targetPage,
      skin1OriginColorObj: {
        isSelectColor: false, progressTrackColor: '#e5e9f2', progressColor: '#20a0ff',
        buttonBackgroundColor: '#44B986', playAndPauseIconColor: '#ffffff'
      },
      skin1ColorObj: {
        isSelectColor: false, progressTrackColor: '#e5e9f2', progressColor: '#20a0ff',
        buttonBackgroundColor: '#44B986', playAndPauseIconColor: '#ffffff'
      },
      skin0OriginColorObj: {
        isSelectColor: false, controlIconColor: '#081A2E', buttonBackgroundColor: '#f5f5f5',
        progressRunwayColor: '#44b986'
      },
      skin0ColorObj: {
        isSelectColor: false, controlIconColor: '#081A2E', buttonBackgroundColor: '#f5f5f5',
        progressRunwayColor: '#44b986'
      },
      createTime: Date.now(),
      update: { progressBar: [{ progressBarSize: '1685429337651' }] },
      qrcodeGap: 15,
      isMusicQRCodeImg: false,
      qrcodeForeground: 'rgba(0, 0, 0, 1)',
      qrcodeBackground: 'rgba(255, 255, 255, 1)',
      playInSequence: false,
      musicScale: { x: 0.478832292773459, y: 0.47883229277345896 },
      isSingleControl: false,
      controlSize: { singleW: 50, singleH: 50, multipleW: 146, multipleH: 50 },
      controlColorList: [
        { hasGradient: true, gradient: {}, color: '#fff', id: 0 },
        { hasGradient: false, gradient: {}, color: '#e1e1e1', id: 1 },
        { hasGradient: false, gradient: {}, color: '#21282D', id: 2 },
        { hasGradient: false, gradient: {}, color: '#999', id: 3 },
        { hasGradient: true, gradient: {}, color: '#fff', id: 4 },
        { hasGradient: true, gradient: {}, color: '#D9D9D9', id: 5 },
        { hasGradient: true, gradient: {}, color: '#21282D', type: 'progress', id: 6 },
        { hasGradient: true, gradient: {}, color: '#fff', type: 'volumeBg', id: 7 },
        { hasGradient: true, gradient: {}, color: '#D9D9D9', type: 'volumeBar', id: 8 },
        { hasGradient: true, gradient: {}, color: '#21282D', type: 'volumeSlider', id: 9 }
      ],
      originalPathWidth: 205,
      originalPathHeight: 31,
      musicTotalTime: mapping.duration
    };
  }

  // 이미 해당 페이지에 오디오 플레이어가 있는지 확인
  function hasExistingAudioPlayer(pageItems) {
    if (!pageItems || !Array.isArray(pageItems)) return false;
    return pageItems.some(function(item) {
      return item.type === 'pluginMusic';
    });
  }

  // readerConfig에 오디오 플레이어 주입
  function injectAudioPlayers() {
    if (injected || !audioConfig || !window.readerConfig) return;

    var pages = window.readerConfig.pages;
    if (!pages || !Array.isArray(pages)) {
      console.warn('[AudioInjector] readerConfig.pages not found');
      return;
    }

    var injectedCount = 0;
    var skippedCount = 0;

    audioConfig.mappings.forEach(function(mapping) {
      var pageIndex = mapping.targetPage - 1; // 0-based index
      if (pageIndex < 0 || pageIndex >= pages.length) {
        console.warn('[AudioInjector] Invalid page index:', mapping.targetPage);
        return;
      }

      var page = pages[pageIndex];
      if (!page.items) {
        page.items = [];
      }

      // 이미 오디오 플레이어가 있으면 스킵
      if (hasExistingAudioPlayer(page.items)) {
        skippedCount++;
        return;
      }

      var pluginMusic = createPluginMusicItem(mapping, audioConfig);
      page.items.push(pluginMusic);
      injectedCount++;
    });

    injected = true;
    console.log('[AudioInjector] Injected ' + injectedCount + ' audio players, skipped ' + skippedCount + ' (already exists)');
  }

  // 키보드 단축키 설정 (숫자 1)
  function setupKeyboardShortcut() {
    document.addEventListener('keydown', function(e) {
      // 숫자 1 키 (KeyCode 49 또는 Numpad 1 = 97)
      if (e.keyCode === 49 || e.keyCode === 97) {
        // 입력 필드에서는 무시
        var tagName = (e.target.tagName || '').toLowerCase();
        if (tagName === 'input' || tagName === 'textarea' || e.target.isContentEditable) {
          return;
        }

        e.preventDefault();
        toggleCurrentPageAudio();
      }
    });
    console.log('[AudioInjector] Keyboard shortcut (1) registered');
  }

  // 현재 페이지 오디오 재생/일시정지 토글
  function toggleCurrentPageAudio() {
    // FlipHTML5 API로 현재 페이지 가져오기
    var currentPages = null;
    if (typeof BookInfo !== 'undefined' && BookInfo.getCurrentPages) {
      currentPages = BookInfo.getCurrentPages();
    }

    if (!currentPages || currentPages.length === 0) {
      console.warn('[AudioInjector] Cannot get current pages');
      return;
    }

    // 현재 표시된 페이지들의 오디오 플레이어 찾기
    var audioControllers = document.querySelectorAll('.audioControler');
    var found = false;

    audioControllers.forEach(function(controller) {
      // 보이는 컨트롤러만 처리
      var rect = controller.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        var playButton = controller.querySelector('.play_button');
        if (playButton) {
          playButton.click();
          found = true;
        }
      }
    });

    if (!found) {
      console.log('[AudioInjector] No visible audio player on current page');
    }
  }

  // audio-config.json 로드
  function loadAudioConfig() {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', 'files/editor/files/audio-config.json', true);
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            audioConfig = JSON.parse(xhr.responseText);
            console.log('[AudioInjector] Loaded audio-config.json with ' + audioConfig.mappings.length + ' mappings');
            waitForReaderConfig();
          } catch (e) {
            console.error('[AudioInjector] Failed to parse audio-config.json:', e);
          }
        } else {
          console.error('[AudioInjector] Failed to load audio-config.json:', xhr.status);
        }
      }
    };
    xhr.send();
  }

  // readerConfig 로딩 대기
  function waitForReaderConfig() {
    if (window.readerConfig && window.readerConfigLoaded) {
      injectAudioPlayers();
    } else {
      setTimeout(waitForReaderConfig, 100);
    }
  }

  // 초기화
  function init() {
    console.log('[AudioInjector] Initializing...');
    loadAudioConfig();
    setupKeyboardShortcut();
  }

  // DOM Ready 후 실행
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
