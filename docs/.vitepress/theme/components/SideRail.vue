<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'

const { theme } = useData()
const route = useRoute()

const statusData = computed(() => theme.value.status || {})
const sidebarCfg = computed(() => statusData.value.sidebar || {})

const show = computed(() => {
  const p = route.path.replace(/\/+$/, '') || '/'
  return !['', '/', '/index.html'].includes(p)
})

/* ---------- 实时日期 / 农历 / 时间 / 时段 ---------- */
const now = ref(null)
let clockTimer = null

const pad = (n) => String(n).padStart(2, '0')

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

const getPeriodLabel = (h) => {
  if (h < 5) return '深夜'
  if (h < 8) return '清晨'
  if (h < 11) return '上午'
  if (h < 13) return '午间'
  if (h < 17) return '午后'
  if (h < 19) return '傍晚'
  if (h < 22) return '夜晚'
  return '夜深'
}

const getLunarText = (d) => {
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      month: 'long',
      day: 'numeric'
    }).formatToParts(d)
    const m = parts.find((p) => p.type === 'month')?.value || ''
    const dayRaw = parts.find((p) => p.type === 'day')?.value || ''
    const dayNum = parseInt(dayRaw, 10)
    const LUNAR_DAYS = [
      '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
      '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
      '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
    ]
    const dayStr = !Number.isNaN(dayNum) && LUNAR_DAYS[dayNum] ? LUNAR_DAYS[dayNum] : dayRaw
    if (m && dayStr) return `农历 ${m}${dayStr}`
  } catch {
    // 忽略旧环境不支持中文农历扩展
  }
  return ''
}

const dateStr = computed(() => {
  if (!now.value) return '—'
  const d = now.value
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`
})

const weekdayStr = computed(() => {
  if (!now.value) return ''
  return WEEKDAYS[now.value.getDay()] || ''
})

const lunarStr = computed(() => {
  if (!now.value) return ''
  return getLunarText(now.value)
})

const timeStr = computed(() => {
  if (!now.value) return '--:--:--'
  const d = now.value
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
})

const periodStr = computed(() => {
  if (!now.value) return ''
  return getPeriodLabel(now.value.getHours())
})

const dayProgress = computed(() => {
  if (!now.value) return 0
  const d = now.value
  const secs = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()
  return Math.round((secs / 86400) * 100)
})

const yearProgress = computed(() => {
  if (!now.value) return 0
  const d = now.value
  const start = new Date(d.getFullYear(), 0, 1).getTime()
  const end = new Date(d.getFullYear() + 1, 0, 1).getTime()
  return Math.round(((d.getTime() - start) / (end - start)) * 100)
})

const todayKey = computed(() => {
  if (!now.value) return ''
  const d = now.value
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
})

/* ---------- 选项卡 ---------- */
const TABS = [
  { key: 'today', label: '今日' },
  { key: 'nav', label: '导览' },
  { key: 'focus', label: '专注' },
  { key: 'notes', label: '随记' }
]
const activeTab = ref('today')

/* ---------- 心情 ---------- */
const DEFAULT_MOODS = [
  { name: '松弛', symbol: '◯', note: '不赶时间，顺其自然' },
  { name: '伏案', symbol: '✎', note: '安安静静写几段字' },
  { name: '出走', symbol: '↗', note: '出门看看天色与街景' },
  { name: '微醺', symbol: '◈', note: '一杯手冲或小酌片刻' },
  { name: '静思', symbol: '◇', note: '留白一点，理理思绪' },
  { name: '雀跃', symbol: '✦', note: '今天有件开心的小事' }
]

const moodList = computed(() => {
  const list = sidebarCfg.value.moods
  return Array.isArray(list) && list.length ? list : DEFAULT_MOODS
})

const selectedMoodName = ref('')

const currentMood = computed(() => {
  const target = selectedMoodName.value || sidebarCfg.value.mood || moodList.value[0]?.name
  return moodList.value.find((m) => m.name === target) || moodList.value[0]
})

const moodNote = computed(() => {
  if (!selectedMoodName.value && sidebarCfg.value.moodNote) {
    return sidebarCfg.value.moodNote
  }
  return currentMood.value?.note || ''
})

const selectMood = (name) => {
  selectedMoodName.value = name
  try {
    localStorage.setItem('cy_sidebar_mood_v1', JSON.stringify({ date: todayKey.value, name }))
  } catch {
    // 忽略无痕模式存储受限
  }
}

/* ---------- 每日寄语 ---------- */
const DEFAULT_QUOTES = [
  '把喜欢的，放在看得见的地方。',
  '不必赶路，光落在哪儿，就在哪儿停一会儿。',
  '写字和拍照一样，留白处往往比满格更耐看。',
  '好东西经得起久用，好句子经得起慢读。'
]

const quoteList = computed(() => {
  const list = sidebarCfg.value.quotes
  return Array.isArray(list) && list.length ? list : DEFAULT_QUOTES
})

const quoteOffset = ref(0)

const dailyQuoteIndex = computed(() => {
  const list = quoteList.value
  if (!list.length) return 0
  if (!now.value) return 0
  const d = now.value
  const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
  return (seed + quoteOffset.value) % list.length
})

const currentQuote = computed(() => quoteList.value[dailyQuoteIndex.value] || '')

const nextQuote = () => {
  quoteOffset.value = (quoteOffset.value + 1) % Math.max(1, quoteList.value.length)
}

/* ---------- 快捷导览 ---------- */
const quickLinks = [
  { text: '首页', link: '/home' },
  { text: '日志', link: '/journal/' },
  { text: '影像', link: '/images/' },
  { text: '品推', link: '/picks/' },
  { text: '作品', link: '/works' },
  { text: '美学', link: '/aesthetics/' },
  { text: '菜艺', link: '/recipes/' },
  { text: '音乐', link: '/music/' },
  { text: '标签', link: '/tags/' },
  { text: '简介', link: '/about' }
]

const isLinkActive = (link) => {
  const cur = route.path.replace(/\/+$/, '') || '/'
  const target = withBase(link).replace(/\/+$/, '') || '/'
  if (target === '/home') return cur === '/home'
  return cur === target || cur.startsWith(target + '/')
}

const recentPosts = computed(() => {
  const list = statusData.value.recentPosts
  return Array.isArray(list) ? list.slice(0, 3) : []
})

const openSearch = () => {
  drawerOpen.value = false
  const btn = document.querySelector('.VPNavBarSearch button')
  if (btn instanceof HTMLElement) btn.click()
}

/* ---------- 专注计时（伴读番茄钟） ---------- */
const FOCUS_PRESETS = [15, 25, 45]
const focusMinutes = ref(25)
const focusLeft = ref(25 * 60)
const focusRunning = ref(false)
const focusFinished = ref(false)
let focusTimer = null

const focusDisplay = computed(() => {
  const m = Math.floor(focusLeft.value / 60)
  const s = focusLeft.value % 60
  return `${pad(m)}:${pad(s)}`
})

const focusProgress = computed(() => {
  const total = focusMinutes.value * 60
  if (!total) return 0
  return Math.min(100, Math.round(((total - focusLeft.value) / total) * 100))
})

const stopFocusInterval = () => {
  if (focusTimer) {
    clearInterval(focusTimer)
    focusTimer = null
  }
}

const setFocusPreset = (min) => {
  stopFocusInterval()
  focusRunning.value = false
  focusFinished.value = false
  focusMinutes.value = min
  focusLeft.value = min * 60
}

const toggleFocus = () => {
  if (focusRunning.value) {
    stopFocusInterval()
    focusRunning.value = false
    return
  }
  if (focusLeft.value <= 0) {
    focusLeft.value = focusMinutes.value * 60
  }
  focusFinished.value = false
  focusRunning.value = true
  focusTimer = setInterval(() => {
    if (focusLeft.value > 1) {
      focusLeft.value -= 1
    } else {
      focusLeft.value = 0
      focusRunning.value = false
      focusFinished.value = true
      stopFocusInterval()
    }
  }, 1000)
}

const resetFocus = () => {
  stopFocusInterval()
  focusRunning.value = false
  focusFinished.value = false
  focusLeft.value = focusMinutes.value * 60
}

/* ---------- 案头随记（本地便签） ---------- */
const notes = ref([])
const noteDraft = ref('')

const saveNotes = () => {
  try {
    localStorage.setItem('cy_sidebar_notes_v1', JSON.stringify(notes.value))
  } catch {
    // 忽略存储受限
  }
}

const addNote = () => {
  const text = noteDraft.value.trim()
  if (!text) return
  notes.value.unshift({
    id: Date.now().toString(36),
    text,
    done: false
  })
  if (notes.value.length > 20) notes.value = notes.value.slice(0, 20)
  noteDraft.value = ''
  saveNotes()
}

const toggleNote = (id) => {
  const item = notes.value.find((n) => n.id === id)
  if (item) {
    item.done = !item.done
    saveNotes()
  }
}

const removeNote = (id) => {
  notes.value = notes.value.filter((n) => n.id !== id)
  saveNotes()
}

/* ---------- 窄屏抽屉 ---------- */
const drawerOpen = ref(false)

watch(
  () => route.path,
  () => {
    drawerOpen.value = false
  }
)

const onKeyDown = (e) => {
  if (e.key === 'Escape' && drawerOpen.value) drawerOpen.value = false
}

onMounted(() => {
  now.value = new Date()
  clockTimer = setInterval(() => {
    now.value = new Date()
  }, 1000)

  try {
    const savedMood = JSON.parse(localStorage.getItem('cy_sidebar_mood_v1') || 'null')
    if (savedMood && savedMood.date === todayKey.value && savedMood.name) {
      selectedMoodName.value = savedMood.name
    }
  } catch {
    // ignore
  }

  try {
    const savedNotes = JSON.parse(localStorage.getItem('cy_sidebar_notes_v1') || '[]')
    if (Array.isArray(savedNotes)) notes.value = savedNotes
  } catch {
    // ignore
  }

  window.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  if (clockTimer) clearInterval(clockTimer)
  stopFocusInterval()
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <template v-if="show">
    <!-- 窄屏悬浮展开按钮 -->
    <button
      type="button"
      class="srail-fab"
      :class="{ 'is-open': drawerOpen }"
      :aria-expanded="drawerOpen"
      aria-label="打开日笺侧栏"
      @click="drawerOpen = !drawerOpen"
    >
      <span class="srail-fab-dot" aria-hidden="true" />
      <span>{{ drawerOpen ? '收起' : '日笺' }}</span>
    </button>

    <!-- 窄屏遮罩 -->
    <div v-if="drawerOpen" class="srail-backdrop" aria-hidden="true" @click="drawerOpen = false" />

    <aside class="srail" :class="{ 'is-open': drawerOpen }" aria-label="案头日笺侧边栏">
      <!-- 顶部：日期 + 农历 + 实时时间 -->
      <header class="srail-clock">
        <div class="srail-date-row">
          <p class="srail-date">{{ dateStr }}</p>
          <span v-if="periodStr" class="srail-period">{{ periodStr }}</span>
        </div>
        <p class="srail-subdate">
          <span>{{ weekdayStr }}</span>
          <template v-if="lunarStr">
            <span class="srail-sep" aria-hidden="true">·</span>
            <span>{{ lunarStr }}</span>
          </template>
        </p>
        <p class="srail-time" aria-live="off">{{ timeStr }}</p>
      </header>

      <!-- 选项卡栏 -->
      <div class="srail-tabs" role="tablist" aria-label="侧栏选项卡">
        <button
          v-for="tab in TABS"
          :key="tab.key"
          type="button"
          role="tab"
          class="srail-tab"
          :class="{ 'is-active': activeTab === tab.key }"
          :aria-selected="activeTab === tab.key"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- 选项卡内容区 -->
      <div class="srail-body">
        <!-- 1. 今日：心情 + 每日寄语 + 时序刻度 -->
        <section v-if="activeTab === 'today'" class="srail-panel" role="tabpanel">
          <div class="srail-block">
            <div class="srail-block-head">
              <span class="srail-k">今日心情</span>
              <span class="srail-mood-badge">
                <i aria-hidden="true">{{ currentMood.symbol }}</i>
                {{ currentMood.name }}
              </span>
            </div>
            <p v-if="moodNote" class="srail-mood-note">{{ moodNote }}</p>
            <div class="srail-mood-grid" role="group" aria-label="切换今日心情">
              <button
                v-for="m in moodList"
                :key="m.name"
                type="button"
                class="srail-mood-chip"
                :class="{ 'is-active': currentMood.name === m.name }"
                @click="selectMood(m.name)"
              >
                <span aria-hidden="true">{{ m.symbol }}</span>{{ m.name }}
              </button>
            </div>
          </div>

          <div class="srail-block">
            <div class="srail-block-head">
              <span class="srail-k">每日寄语</span>
              <button type="button" class="srail-mini-btn" @click="nextQuote">换一句 ↻</button>
            </div>
            <blockquote class="srail-quote">{{ currentQuote }}</blockquote>
          </div>

          <div class="srail-block srail-block-last">
            <div class="srail-meter">
              <div class="srail-meter-head">
                <span class="srail-k">今日已过</span>
                <span class="srail-num">{{ dayProgress }}%</span>
              </div>
              <div class="srail-bar"><i :style="{ width: dayProgress + '%' }" /></div>
            </div>
            <div class="srail-meter">
              <div class="srail-meter-head">
                <span class="srail-k">今年已过</span>
                <span class="srail-num">{{ yearProgress }}%</span>
              </div>
              <div class="srail-bar"><i :style="{ width: yearProgress + '%' }" /></div>
            </div>
          </div>
        </section>

        <!-- 2. 导览：全站直达 + 最新日志 + 快捷工具 -->
        <section v-else-if="activeTab === 'nav'" class="srail-panel" role="tabpanel">
          <div class="srail-block">
            <div class="srail-block-head">
              <span class="srail-k">板块直达</span>
            </div>
            <nav class="srail-nav-grid" aria-label="全站快捷导览">
              <a
                v-for="item in quickLinks"
                :key="item.link"
                :href="withBase(item.link)"
                class="srail-nav-link"
                :class="{ 'is-active': isLinkActive(item.link) }"
                @click="drawerOpen = false"
              >
                {{ item.text }}
              </a>
            </nav>
          </div>

          <div v-if="recentPosts.length" class="srail-block">
            <div class="srail-block-head">
              <span class="srail-k">近期日志</span>
              <a class="srail-mini-link" :href="withBase('/journal/')" @click="drawerOpen = false">全部 →</a>
            </div>
            <ul class="srail-recent">
              <li v-for="p in recentPosts" :key="p.link">
                <a :href="withBase(p.link)" class="srail-recent-link" @click="drawerOpen = false">
                  <span class="srail-recent-title">{{ p.title }}</span>
                  <time v-if="p.date" class="srail-recent-date">{{ p.date.slice(5) }}</time>
                </a>
              </li>
            </ul>
          </div>

          <div class="srail-block srail-block-last">
            <div class="srail-actions-row">
              <button type="button" class="srail-pill-btn" @click="openSearch">搜索文章</button>
              <a class="srail-pill-btn" :href="withBase('/feed.xml')">RSS 订阅</a>
            </div>
          </div>
        </section>

        <!-- 3. 专注：案头伴读计时 -->
        <section v-else-if="activeTab === 'focus'" class="srail-panel" role="tabpanel">
          <div class="srail-block srail-block-last">
            <div class="srail-block-head">
              <span class="srail-k">案头伴读</span>
              <span class="srail-num">{{ focusMinutes }} 分钟</span>
            </div>
            <div class="srail-focus-presets">
              <button
                v-for="m in FOCUS_PRESETS"
                :key="m"
                type="button"
                class="srail-mood-chip"
                :class="{ 'is-active': focusMinutes === m }"
                @click="setFocusPreset(m)"
              >
                {{ m }} 分
              </button>
            </div>
            <p class="srail-focus-time">{{ focusDisplay }}</p>
            <div class="srail-bar"><i :style="{ width: focusProgress + '%' }" /></div>
            <p v-if="focusFinished" class="srail-focus-tip">一炷香毕，起身歇口气吧。</p>
            <div class="srail-actions-row srail-focus-actions">
              <button
                type="button"
                class="srail-pill-btn is-primary"
                @click="toggleFocus"
              >
                {{ focusRunning ? '暂停' : focusLeft < focusMinutes * 60 && focusLeft > 0 ? '继续' : '开始专注' }}
              </button>
              <button type="button" class="srail-pill-btn" @click="resetFocus">重置</button>
            </div>
          </div>
        </section>

        <!-- 4. 随记：本地便签 -->
        <section v-else class="srail-panel" role="tabpanel">
          <div class="srail-block srail-block-last">
            <div class="srail-block-head">
              <span class="srail-k">案头随记</span>
              <span class="srail-num">{{ notes.length }} 条</span>
            </div>
            <form class="srail-note-form" @submit.prevent="addNote">
              <input
                v-model="noteDraft"
                type="text"
                maxlength="120"
                class="srail-note-input"
                placeholder="记一句灵感或待办…"
                aria-label="新增随记"
              />
              <button type="submit" class="srail-note-add">记下</button>
            </form>
            <ul v-if="notes.length" class="srail-note-list">
              <li v-for="item in notes" :key="item.id" class="srail-note-item" :class="{ 'is-done': item.done }">
                <button
                  type="button"
                  class="srail-note-check"
                  :aria-label="item.done ? '取消完成' : '标记完成'"
                  @click="toggleNote(item.id)"
                >
                  {{ item.done ? '✓' : '' }}
                </button>
                <span class="srail-note-text">{{ item.text }}</span>
                <button
                  type="button"
                  class="srail-note-del"
                  aria-label="删除"
                  @click="removeNote(item.id)"
                >
                  ×
                </button>
              </li>
            </ul>
            <p v-else class="srail-note-empty">读到喜欢的句子，或闪过的念头，都可先落在这里（仅存本机浏览器）。</p>
          </div>
        </section>
      </div>
    </aside>
  </template>
</template>
