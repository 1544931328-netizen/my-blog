<script setup>
import { nextTick, ref } from 'vue'

const endpoints = [
  'https://api.ballonecuan.com/api/chat',
  'https://ballonecuan-chat.vercel.app/api/chat'
]
let endpoint = endpoints[0]

async function postChat(payload) {
  let lastError = null
  for (const url of [endpoint, ...endpoints.filter((u) => u !== endpoint)]) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        endpoint = url
        return res
      }
      lastError = new Error('HTTP ' + res.status)
    } catch (err) {
      lastError = err
    }
  }
  throw lastError || new Error('No endpoint')
}

const greeting = {
  role: 'assistant',
  content: '你好，我是这个站的 AI 助手。可以问我站里写过什么、某篇文章讲了什么，也可以随便聊两句。'
}

const messages = ref([greeting])
const input = ref('')
const sending = ref(false)
const error = ref('')
const streamEl = ref(null)
const inputEl = ref(null)

const suggestions = [
  '这个站都写了什么？',
  '最近一篇公众号讲了什么？',
  '推荐几篇头条的文章',
  '你是谁？'
]

const scrollToBottom = async () => {
  await nextTick()
  if (streamEl.value) {
    streamEl.value.scrollTop = streamEl.value.scrollHeight
  }
}

const resize = () => {
  const el = inputEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 140) + 'px'
}

const send = async (text) => {
  const content = (text ?? input.value).trim()
  if (!content || sending.value) return

  error.value = ''
  messages.value.push({ role: 'user', content })
  messages.value.push({ role: 'assistant', content: '' })
  input.value = ''
  await nextTick()
  resize()
  scrollToBottom()

  sending.value = true
  const assistant = messages.value[messages.value.length - 1]

  try {
    const history = messages.value
      .filter((m) => m.content)
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content }))

    const res = await postChat({ messages: history })

    if (!res.body) {
      throw new Error('No stream')
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed.startsWith('data:')) continue
        const data = trimmed.slice(5).trim()
        if (!data || data === '[DONE]') continue
        try {
          const json = JSON.parse(data)
          const delta = json.choices?.[0]?.delta?.content
          if (delta) {
            assistant.content += delta
            scrollToBottom()
          }
        } catch {
          // 忽略不完整的心跳或非 JSON 行
        }
      }
    }

    if (!assistant.content) {
      assistant.content = '这次没收到内容，再问一次试试。'
    }
  } catch {
    error.value = '对话服务还没接通。'
    assistant.content = ''
    messages.value = messages.value.filter((m) => m !== assistant)
  } finally {
    sending.value = false
    scrollToBottom()
    inputEl.value?.focus()
  }
}

const onKeydown = (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    send()
  }
}
</script>

<template>
  <div class="ask">
    <div class="ask-panel">
      <div ref="streamEl" class="ask-stream" aria-live="polite">
        <div
          v-for="(m, i) in messages"
          :key="i"
          class="ask-row"
          :class="m.role === 'user' ? 'is-user' : 'is-ai'"
        >
          <div v-if="m.role === 'assistant'" class="ask-avatar" aria-hidden="true">DS</div>
          <div class="ask-bubble">
            <span v-if="m.content" class="ask-text">{{ m.content }}</span>
            <span v-else class="ask-typing" aria-label="正在回复">
              <i></i><i></i><i></i>
            </span>
          </div>
        </div>

        <p v-if="error" class="ask-error">
          对话服务还没接通。可以先去
          <a href="https://chat.deepseek.com" target="_blank" rel="noopener">DeepSeek 网页版</a>
          聊，或者等我把后端接上。
        </p>
      </div>

      <div v-if="messages.length === 1" class="ask-suggest">
        <button v-for="s in suggestions" :key="s" type="button" class="ask-chip" @click="send(s)">
          {{ s }}
        </button>
      </div>

      <form class="ask-compose" @submit.prevent="send()">
        <textarea
          ref="inputEl"
          v-model="input"
          class="ask-input"
          rows="1"
          placeholder="问点什么……"
          :disabled="sending"
          @input="resize"
          @keydown="onKeydown"
        ></textarea>
        <button class="ask-send" type="submit" :disabled="sending || !input.trim()">
          {{ sending ? '…' : '发送' }}
        </button>
      </form>
    </div>

    <p class="ask-foot">
      回答由 DeepSeek 生成，可能有错。重要的事，自己再核一遍。
    </p>
  </div>
</template>
