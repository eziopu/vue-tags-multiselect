import { ref, reactive, computed, watch, nextTick, onMounted, onScopeDispose } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import useUniqueId from './useUniqueId'

/**
 * 選單放在哪裡、怎麼定位：
 * - `inline`：留在元件裡 position: absolute（瀏覽器沒有 Popover API、jsdom、SSR 的第一次渲染）
 * - `anchor`：Popover API 放進 top layer，位置交給 CSS anchor positioning（空間不夠時自動翻到上方／另一側）
 * - `fixed`：放進 top layer，但瀏覽器沒有 anchor positioning（Firefox）：由 JS 量位置、捲動／縮放時跟著更新
 *
 * 進 top layer 後不會被祖先的 overflow 裁切，也不用管 z-index；DOM 位置不變，所以焦點判斷（contains）與選擇器照常
 */
export type DropdownLayerMode = 'inline' | 'anchor' | 'fixed'

export interface UseDropdownPositionDeps {
  isVisible: ComputedRef<boolean>
  editTagId: Ref<number>
  elApp: Ref<HTMLElement | null>
  elControls: Ref<HTMLElement | null>
}

/** 讀給使用者的寬度：輸入框那一列的寬度，可用來設選單的 min-width／width（預設當 max-width） */
const INPUT_WIDTH_VAR = '--v-tags-multiselect__input-width'

const detectMode = (): DropdownLayerMode => {
  if (
    typeof HTMLElement === 'undefined' ||
    typeof HTMLElement.prototype.showPopover !== 'function'
  ) {
    return 'inline'
  }
  // 和樣式裡的 @supports 同一組條件
  const anchorSupported =
    typeof CSS !== 'undefined' &&
    CSS.supports('top', 'anchor(bottom)') &&
    CSS.supports('position-try-fallbacks', 'flip-block')
  return anchorSupported ? 'anchor' : 'fixed'
}

const isOpen = (el: HTMLElement): boolean => el.matches(':popover-open')

export default function useDropdownPosition(dep: UseDropdownPositionDeps) {
  const { isVisible, editTagId, elApp, elControls } = dep

  // SSR 與 hydration 都是 inline，掛載後才換：伺服器不知道瀏覽器支援什麼
  const mode = ref<DropdownLayerMode>('inline')

  /** 選單最外層（帶 popover 屬性的那一層） */
  const elLayer = ref<HTMLElement | null>(null)

  /** 選單接在誰下面：輸入框那一列，或就地編輯中的 tag 值 */
  const anchorTarget = ref<'controls' | 'edit'>('controls')

  // anchor-name 要整頁唯一；useId 的結果可能帶冒號（Vue 3.5.0 是 v:0），換成連字號
  const anchorBase = `--${useUniqueId('v-tags-multiselect-anchor').replace(/[^\w-]/g, '-')}`
  const anchorNames = { controls: `${anchorBase}-controls`, edit: `${anchorBase}-edit` }

  const findEditTag = (): HTMLElement | null =>
    elApp.value?.querySelector<HTMLElement>(
      '.v-tags-multiselect__tags .v-tag.editing .v-tag__value.editing'
    ) ?? null

  // ============== inline：相對於輸入框那一列（1.x 起的做法） ==============

  // 接在輸入框下方時用 inset-inline-start（RTL 時靠右）；接在編輯中的 tag 下方時用量到的實際位置（left）。
  // 用百分比，不在掛載時量高度（放在一開始隱藏的 modal／分頁裡會量到 0，選單就蓋住輸入框）
  const inlineOffset = reactive({ top: '100%', insetInlineStart: '0px', left: '' })

  // ============== fixed：JS 算出相對於視窗的座標 ==============

  const fixedBox = reactive({ top: '0px', left: '0px', inputWidth: '' })

  const placeFixed = (): void => {
    const layer = elLayer.value
    const controls = elControls.value
    if (mode.value != 'fixed' || layer == null || controls == null) {
      return
    }
    const anchor = (anchorTarget.value == 'edit' ? findEditTag() : null) ?? controls
    const a = anchor.getBoundingClientRect()
    const viewportWidth = document.documentElement.clientWidth
    const viewportHeight = document.documentElement.clientHeight

    // 先直接寫進 DOM 再量（Vue 下一次渲染才會套用 fixedBox）：寬度上限換成這次的輸入框寬度，
    // 並移到最左邊，shrink-to-fit 的寬度才不會被上一次的 left 壓窄。offsetWidth／offsetHeight 不受進場動畫的 scaleY 影響
    fixedBox.inputWidth = `${controls.getBoundingClientRect().width}px`
    layer.style.setProperty(INPUT_WIDTH_VAR, fixedBox.inputWidth)
    layer.style.left = '0px'
    const width = layer.offsetWidth
    const height = layer.offsetHeight

    // 上下：預設在下方；下方放不下、且上方空間比較大時翻到上方
    const below = viewportHeight - a.bottom
    const above = a.top
    const top = height > below && above > below ? a.top - height : a.bottom

    // 左右：和 anchor 的起點對齊（RTL 是右緣）；超出視窗時改成和終點對齊，最後再夾在視窗內
    const rtl = getComputedStyle(layer).direction == 'rtl'
    let left = rtl ? a.right - width : a.left
    if (rtl == false && left + width > viewportWidth) {
      left = a.right - width
    } else if (rtl == true && left < 0) {
      left = a.left
    }
    left = Math.min(Math.max(left, 0), Math.max(viewportWidth - width, 0))

    fixedBox.top = `${top}px`
    fixedBox.left = `${left}px`
    layer.style.top = fixedBox.top
    layer.style.left = fixedBox.left
  }

  // 打開期間跟著捲動（任何一層捲動容器）、視窗縮放、元件或選單大小改變更新位置；每個畫格最多算一次
  let stopFollowing: (() => void) | null = null

  const followFixed = (): void => {
    if (mode.value != 'fixed') {
      return
    }
    placeFixed()
    if (stopFollowing != null) {
      return
    }
    let frame = 0
    const schedule = (): void => {
      if (frame == 0) {
        frame = requestAnimationFrame(() => {
          frame = 0
          placeFixed()
        })
      }
    }
    window.addEventListener('scroll', schedule, { capture: true, passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    const observer = new ResizeObserver(schedule)
    if (elApp.value != null) observer.observe(elApp.value)
    if (elLayer.value != null) observer.observe(elLayer.value)

    stopFollowing = () => {
      window.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
      observer.disconnect()
      cancelAnimationFrame(frame)
      stopFollowing = null
    }
  }

  // ============== 打開／關上 top layer ==============

  // 離場動畫結束才離開 top layer：由 <Transition> 的 after-leave 呼叫（沒有動畫時由下面的 watch 直接關）
  const closeLayer = (): void => {
    const layer = elLayer.value
    if (mode.value == 'inline' || layer == null || isVisible.value == true) {
      return
    }
    stopFollowing?.()
    if (isOpen(layer) == true) {
      layer.hidePopover()
    }
  }

  // 打開不靠 <Transition> 的 hook：@vue/test-utils 預設把 Transition 換成 stub，hook 不會觸發。
  // 也涵蓋呼叫 initialize() 重建根元素（換了一個選單元素）、掛載後才決定 mode
  watch(
    [isVisible, elLayer, mode],
    async () => {
      const layer = elLayer.value
      if (mode.value == 'inline' || layer == null) {
        return
      }
      // v-show 拿掉 display: none 之前先進 top layer，進場動畫從 top layer 開始
      if (isVisible.value == true && layer.isConnected == true && isOpen(layer) == false) {
        layer.showPopover()
      }
      // 等 v-show 套用 display（它在這個 watch 之後才執行）
      await nextTick()
      if (elLayer.value !== layer) {
        return
      }
      if (isVisible.value == true) {
        // 已經量得到大小，fixed 才算得出位置
        followFixed()
      } else if (layer.style.display == 'none') {
        // 沒有離場動畫（transition 關閉、Transition 被換成 stub）：v-show 已經藏起來，現在就關
        closeLayer()
      }
    },
    { flush: 'post' }
  )

  // ============== 換 anchor：開始／結束就地編輯 tag ==============

  const anchorToControls = (): void => {
    anchorTarget.value = 'controls'
    inlineOffset.insetInlineStart = '0px'
    inlineOffset.left = ''
    inlineOffset.top = '100%'
  }

  watch(
    editTagId,
    async (value: number) => {
      if (value == -1) {
        anchorToControls()
        return
      }

      await nextTick()
      // 等待期間元件可能已卸載
      if (elControls.value == null || elApp.value == null) {
        return
      }

      const editTag = isVisible.value ? findEditTag() : null
      if (editTag == null) {
        anchorToControls()
        return
      }

      anchorTarget.value = 'edit'
      const elControlsRect = elControls.value.getBoundingClientRect()
      const elTagRect = editTag.getBoundingClientRect()
      inlineOffset.insetInlineStart = ''
      inlineOffset.left = `${elTagRect.left - elControlsRect.left || 0}px`
      inlineOffset.top = `${elTagRect.bottom - elControlsRect.top || 0}px`
    },
    { immediate: true }
  )

  watch(anchorTarget, () => {
    if (stopFollowing != null) {
      nextTick(placeFixed)
    }
  })

  // ============== 綁到 template 的樣式 ==============

  /** 選單最外層的 inline style */
  const layerStyle = computed<Record<string, string>>(() => {
    if (mode.value == 'anchor') {
      return {
        positionAnchor: anchorNames[anchorTarget.value],
        [INPUT_WIDTH_VAR]: `anchor-size(${anchorNames.controls} width)`
      }
    }
    if (mode.value == 'fixed') {
      return {
        top: fixedBox.top,
        left: fixedBox.left,
        [INPUT_WIDTH_VAR]: fixedBox.inputWidth || '100vw'
      }
    }
    // inline：containing block 就是輸入框那一列
    const style: Record<string, string> = { top: inlineOffset.top, [INPUT_WIDTH_VAR]: '100%' }
    if (inlineOffset.left != '') style.left = inlineOffset.left
    if (inlineOffset.insetInlineStart != '') style.insetInlineStart = inlineOffset.insetInlineStart
    return style
  })

  const layerClass = computed(() => ({ anchored: mode.value == 'anchor' }))

  // 確定支援才加 popover 屬性：jsdom 的預設樣式會把沒打開的 [popover] 藏起來（裡面也拿不到焦點），卻沒有 showPopover() 能打開
  const layerPopover = computed(() => (mode.value == 'inline' ? undefined : 'manual'))

  /** 輸入框那一列的 anchor-name */
  const controlsStyle = computed(() => {
    const style: Record<string, string> = {}
    if (mode.value == 'anchor') style.anchorName = anchorNames.controls
    return style
  })

  /** 根元素：編輯中 tag 值的 anchor-name 經 CSS 變數交給樣式（那個元素在子元件裡） */
  const appStyle = computed(() => {
    const style: Record<string, string> = {}
    if (mode.value == 'anchor') style['--v-tags-multiselect--edit-anchor'] = anchorNames.edit
    return style
  })

  onMounted(() => {
    mode.value = detectMode()
  })

  onScopeDispose(() => {
    stopFollowing?.()
  })

  return {
    elLayer,
    layerMode: mode,
    layerStyle,
    layerClass,
    layerPopover,
    controlsStyle,
    appStyle,
    closeLayer
  }
}
