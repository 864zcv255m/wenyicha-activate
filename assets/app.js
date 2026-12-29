/* 文易查 · 激活页逻辑 v1.0.6
   ────────────────────────────────────────────────────────────
   流程：买家输入卡密（WY-XXXX-XXXX）+ 手环激活页的 6 位设备码
        → POST <supabaseUrl>/rest/v1/rpc/wyc_redeem_v2 { p_cdk, p_device }
        → 服务端校验「存在且未使用」→ 原子占用 → 按卡密版本返回
          { ok:true, key:"6位密钥", ver:1..3, verName:"初中版|高中版|专业版" }（再次查询同一设备带 again:true）
   说明：密钥只在数据库里计算（wyc_tier_key），网页不含算法、不参与校验；
        手环端自带同一算法做离线校验（三把版本密钥逐一比对）。
   失败原因：invalid / notfound / used / throttled
*/
(function () {
'use strict'

var CFG = window.WYCCONFIG || {}

var ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
var ALPHA_RE = new RegExp('[' + ALPHA + ']', 'g')
var CDK_RE = /^WY-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/
var CODE_RE = /^[2-9]{6}$/
var KEY_RE = /^[0-9]{6}$/

var $ = function (id) { return document.getElementById(id) }
var form = $('form'), cdkEl = $('cdk'), codeEl = $('code'), btn = $('btn')
var fCdk = $('f-cdk'), fCode = $('f-code')
var keyEl = $('key'), keywrap = $('keywrap'), msgEl = $('msg'), toastEl = $('toast')
var keyVer = $('keyver'), copyBtn = $('copy')

var busy = false, lastKey = ''

function onlyAlpha(s) {
  var m = String(s || '').toUpperCase().match(ALPHA_RE)
  return m ? m.join('') : ''
}
function normalizeCdk(raw) {
  var s = onlyAlpha(raw)
  if (s.indexOf('WY') === 0) s = s.slice(2)
  s = s.slice(0, 8)
  if (!s.length) return ''
  if (s.length <= 4) return 'WY-' + s
  return 'WY-' + s.slice(0, 4) + '-' + s.slice(4)
}
function normalizeCode(raw) {
  var m = String(raw || '').match(/[2-9]/g)
  return m ? m.join('').slice(0, 6) : ''
}

function keepCaret(el, v) {
  var atEnd = el.selectionStart === el.value.length
  el.value = v
  if (atEnd) { try { el.setSelectionRange(v.length, v.length) } catch (e) {} }
}
cdkEl.addEventListener('input', function () { keepCaret(this, normalizeCdk(this.value)) })
codeEl.addEventListener('input', function () { keepCaret(this, normalizeCode(this.value)) })

;[[cdkEl, fCdk], [codeEl, fCode]].forEach(function (pair) {
  pair[0].addEventListener('focus', function () { pair[1].classList.add('is-focus'); pair[1].classList.remove('is-err') })
  pair[0].addEventListener('blur', function () { pair[1].classList.remove('is-focus') })
})

function markVersion(ver) {
  var cards = document.querySelectorAll('.ver')
  for (var i = 0; i < cards.length; i++) {
    cards[i].classList.toggle('on', String(ver) === cards[i].getAttribute('data-ver'))
  }
}

function showKey(k, ver, verName, again) {
  lastKey = k
  keyEl.innerHTML = ''
  k.split('').forEach(function (d, i) {
    var s = document.createElement('span')
    s.textContent = d
    s.style.animationDelay = (i * 55) + 'ms'
    keyEl.appendChild(s)
  })
  if (keyVer) {
    keyVer.textContent = (verName ? (verName + '密钥') : '激活密钥') + (again ? ' · 重复查看' : '')
    keyVer.hidden = false
  }
  markVersion(ver || 0)
  keywrap.hidden = false
  keywrap.style.animation = 'none'
  void keywrap.offsetWidth
  keywrap.style.animation = ''
  msgEl.hidden = true
  setTimeout(function () { try { keywrap.scrollIntoView({ behavior: 'smooth', block: 'center' }) } catch (e) {} }, 80)
}
function showMsg(t, ok) {
  msgEl.textContent = t
  msgEl.hidden = false
  msgEl.classList.toggle('ok', !!ok)
  keywrap.hidden = true
}
function shake(el) {
  el.classList.remove('shake')
  void el.offsetWidth
  el.classList.add('shake')
}

function copyText(text, done) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, fallback)
  } else { fallback() }
  function fallback() {
    try {
      var t = document.createElement('textarea')
      t.value = text
      t.setAttribute('readonly', '')
      t.style.cssText = 'position:absolute;left:-9999px'
      document.body.appendChild(t)
      t.select()
      document.execCommand('copy')
      document.body.removeChild(t)
      done()
    } catch (e) { done() }
  }
}
function toast() {
  if (!toastEl) return
  toastEl.classList.add('on')
  clearTimeout(toast._t)
  toast._t = setTimeout(function () { toastEl.classList.remove('on') }, 1400)
}
function copyKey() {
  if (!lastKey) return
  copyText(lastKey, toast)
}
keyEl.addEventListener('click', copyKey)
if (copyBtn) copyBtn.addEventListener('click', copyKey)

var REASON = {
  invalid: '卡密或设备码格式不对，请核对后重试',
  notfound: '卡密无效，请核对是否输错（注意 0/O、1/I 已剔除）',
  used: '这张卡密已绑定其他设备，换设备需另购',
  throttled: '尝试过于频繁，请 10 分钟后再试'
}
function fail(reason) {
  msgEl.classList.remove('ok')
  showMsg(REASON[reason] || '验证失败，请稍后再试')
}

function cfgReady() {
  return CFG.supabaseUrl && /^https:\/\//.test(CFG.supabaseUrl) &&
         CFG.anonKey && !/^YOUR_/.test(CFG.supabaseUrl) && !/^YOUR_/.test(CFG.anonKey)
}
function firstProblem() {
  var cdk = cdkEl.value
  if (!cdk) return { box: fCdk, el: cdkEl, msg: '请先输入激活卡密' }
  if (!CDK_RE.test(cdk)) return { box: fCdk, el: cdkEl, msg: '卡密格式为 WY-XXXX-XXXX' }
  var code = codeEl.value
  if (!code) return { box: fCode, el: codeEl, msg: '请先输入设备码' }
  if (!CODE_RE.test(code)) return { box: fCode, el: codeEl, msg: '设备码是 6 位数字（只含 2~9）' }
  return null
}

function submit(e) {
  if (e) e.preventDefault()
  if (busy) return

  var p = firstProblem()
  if (p) {
    msgEl.classList.remove('ok')
    showMsg(p.msg)
    p.box.classList.add('is-err'); shake(p.box)
    try { p.el.focus() } catch (err) {}
    return
  }
  if (!cfgReady()) { showMsg('站点未配置数据库，请联系作者'); return }

  var cdk = cdkEl.value, code = codeEl.value
  busy = true
  btn.classList.add('loading')
  btn.disabled = true
  msgEl.hidden = true

  fetch(CFG.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/wyc_redeem_v2', {
    method: 'POST',
    headers: {
      'apikey': CFG.anonKey,
      'Authorization': 'Bearer ' + CFG.anonKey,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({ p_cdk: cdk, p_device: code })
  }).then(function (res) {
    return res.text().then(function (txt) {
      var data = null
      try { data = txt ? JSON.parse(txt) : null } catch (err) { data = null }
      if (!res.ok) {
        var m = data && (data.message || data.hint || data.error)
        throw new Error(m || ('HTTP ' + res.status))
      }
      if (!data || data.ok !== true) { fail(data && data.reason); return null }
      var k = String(data.key || '')
      if (!KEY_RE.test(k)) { showMsg('服务端未返回密钥，请联系作者'); return null }
      showKey(k, Number(data.ver) || 0, data.verName || '', !!data.again)
      if (!data.again) copyKey()
      return k
    })
  }).catch(function (err) {
    var m = err && err.message ? String(err.message) : ''
    if (/^HTTP \d{3}/.test(m)) showMsg('服务返回异常，请稍后重试')
    else if (/failed to fetch|networkerror|load failed|network|timeout|aborted/i.test(m)) showMsg('无法连接服务器，请检查网络后重试')
    else if (m) showMsg('服务异常：' + m.slice(0, 60))
    else showMsg('无法连接服务器，请检查网络后重试')
    if (window.console) console.warn('[redeem]', m || err)
  }).then(function () {
    busy = false
    btn.classList.remove('loading')
    btn.disabled = false
  })
}

form.addEventListener('submit', submit)
cdkEl.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { e.preventDefault(); codeEl.focus() }
})

if (CFG.afdianUrl && /^https:\/\//.test(CFG.afdianUrl)) {
  var buy = $('buy')
  if (buy) buy.href = CFG.afdianUrl
}

var panel = form
if (panel && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
  var raf = 0
  panel.addEventListener('pointermove', function (e) {
    if (raf) return
    raf = requestAnimationFrame(function () {
      raf = 0
      var r = panel.getBoundingClientRect()
      panel.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%')
      panel.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%')
    })
  })
}
})()
