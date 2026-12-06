import Image from "next/image"
import Link from "next/link"
import { ArrowDown, ArrowRight, BookOpen, Heart, LockKeyhole, Mic2, Sparkles } from "lucide-react"

const chapters = [
  { number: "01", title: "从一个画面开始", body: "一段声音、一件旧物，或一个突然想起的名字。没有固定顺序，也没有标准答案。" },
  { number: "02", title: "慢慢说，有人在听", body: "温和的对话陪您回忆。想停下、换个话题，或下次再说，都可以。" },
  { number: "03", title: "亲手确认，再珍藏", body: "每一篇整理后的故事都由您修改、补充并确认，才会收入专属故事书。" },
]

export default function HomePage() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <Link href="/" className="brand" aria-label="人生回响 Echo 首页"><span className="brand-mark"><BookOpen aria-hidden="true" /></span><span>人生回响 <i>Echo</i></span></Link>
        <nav aria-label="主导航" className="landing-links"><a href="#about">产品介绍</a><a href="#idea">我们的理念</a><Link href="/demo">体验流程</Link><Link className="nav-cta" href="/demo">免登录体验 <ArrowRight aria-hidden="true" /></Link></nav>
      </header>

      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> 一部由您亲自书写的回忆录</span>
          <h1 id="hero-title">每个人的一生，<br />都值得被<span className="ink-underline">认真听见。</span></h1>
          <p className="hero-lede">用一场温柔的对话，留住那些不该被遗忘的人生故事。</p>
          <div className="hero-actions"><Link className="button button-primary button-large" href="/demo">开始体验 <ArrowRight aria-hidden="true" /></Link><a className="text-link" href="#about">了解产品 <ArrowDown aria-hidden="true" /></a></div>
          <div className="hero-footnote"><span className="avatar-stack"><span>林</span><span>陈</span><span>周</span></span><span>没有任务，没有催促，<br />想起什么就从哪里说起。</span></div>
        </div>
        <div className="hero-art-wrap">
          <div className="hero-art-frame"><Image src="/echo-memory-cover.png" alt="老人坐在窗边翻看旧照片与手写信件" fill priority sizes="(max-width: 800px) 100vw, 48vw" className="hero-art" /></div>
          <div className="photo-caption"><span className="caption-rule" /><span>一张旧照片，也是一扇门</span><span className="caption-year">记忆 · 01</span></div>
          <div className="note-card"><span className="note-scribble">“</span><p>那时候没有什么特别的安排，只是觉得一家人都在身边，日子就很踏实。</p><span className="note-sign">一段尚未写完的故事</span></div>
          <div className="sun-stamp" aria-hidden="true">让记忆<br />慢慢发声</div>
        </div>
        <div className="hero-index"><span>01</span><span className="index-line" /><span>04</span></div>
      </section>

      <section className="trust-strip" aria-label="产品原则"><span><Heart /> 以人为中心的怀旧陪伴</span><span><LockKeyhole /> 故事与声音，由您决定如何分享</span><span><Sparkles /> AI 整理，不替您编造</span></section>

      <section className="section-intro" id="about">
        <div className="section-kicker">一场关于倾听的练习 <span>—</span> ABOUT ECHO</div>
        <div className="intro-grid"><h2>让记忆被听见，<br />让人生被看见。</h2><p>人生回响是一位耐心的数字陪伴者。它不会替您定义人生，也不催您回忆往事。它只在您愿意的时候，陪您把那些珍贵的片段慢慢讲出来、整理好，留给自己，也留给在乎的人。</p></div>
      </section>

      <section className="steps-section" aria-labelledby="steps-title">
        <div className="steps-heading"><div><div className="section-kicker">从一句话开始</div><h2 id="steps-title">每一步，都由您决定。</h2></div><span className="steps-aside">不必从头讲起<br />也没有结束期限。</span></div>
        <div className="steps-grid">{chapters.map((chapter) => <article className="step-card" key={chapter.number}><span className="step-number">{chapter.number}</span><div className="step-icon">{chapter.number === "01" ? <Mic2 /> : chapter.number === "02" ? <Heart /> : <BookOpen />}</div><h3>{chapter.title}</h3><p>{chapter.body}</p><span className="step-bottom">人生回响 <span>·</span> {chapter.number}</span></article>)}</div>
      </section>

      <section className="idea-section" id="idea"><div className="idea-mark">「</div><div><div className="section-kicker">一点理论，一份敬意</div><h2>记忆不是档案，<br />而是一个人走过的路。</h2><p>我们借鉴社会工作中的怀旧疗法与心理学人生回顾的思路，把讲述的节奏交还给讲述者。它不是医疗服务或心理诊断，而是一段以尊重、倾听与选择权为前提的陪伴。</p></div><span className="idea-seal">温柔<br />倾听</span></section>

      <section className="closing-section"><div className="closing-art"><Image src="/echo-memory-cover.png" alt="铺在木桌上的旧家庭照片" fill sizes="(max-width: 760px) 100vw, 45vw" className="closing-image" /></div><div className="closing-copy"><div className="section-kicker">写给家人的那封信</div><h2>有一天，<br />他们会想再听一次。</h2><p>每篇故事都可以关联一段您授权的原声音频。由您决定分享范围，也可以随时撤回。</p><Link className="button button-primary" href="/demo">体验一段回忆 <ArrowRight aria-hidden="true" /></Link></div></section>

      <footer className="landing-footer"><Link href="/" className="brand"><span className="brand-mark"><BookOpen /></span><span>人生回响 <i>Echo</i></span></Link><p>让记忆被听见，让人生被看见。</p><div><Link href="/demo">进入演示</Link><span>隐私优先 · 本人确认 · 随时撤回</span></div></footer>
    </main>
  )
}
