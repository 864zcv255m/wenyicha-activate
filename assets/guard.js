/* 文易查 · 页面防护（仅拦截调试快捷键，不拦截正常操作；不是安全边界） */
(function () {
'use strict'
var CFG = window.WYCCONFIG || {}
var P = CFG.protection || {}
if (P.mode === 'off' || P.mode === undefined) { /* 默认即关闭 */ }
if (P.mode === 'soft') {
  document.addEventListener('contextmenu', function (e) { e.preventDefault() })
  if (P.blockKeys !== false) {
    document.addEventListener('keydown', function (e) {
      var k = e.key || ''
      if (k === 'F12' || (e.ctrlKey && e.shiftKey && /^[IJC]$/i.test(k))) e.preventDefault()
    })
  }
}
})()
