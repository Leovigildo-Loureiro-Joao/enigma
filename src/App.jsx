import { useEffect, useState } from 'react'
import enigmasData from './enigmas_natal_400.json'
import './App.css'

const ROUND_SECONDS = 5 * 60
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

function App() {
  const [currentEnigma, setCurrentEnigma] = useState(null)
  const [usedNumbers, setUsedNumbers] = useState([])
  const [remainingSeconds, setRemainingSeconds] = useState(ROUND_SECONDS)
  const [phase, setPhase] = useState('idle')
  const [letter, setLetter] = useState('')
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installMessage, setInstallMessage] = useState('')
  const [mobileView, setMobileView] = useState('timer')

  useEffect(() => {
    function handleInstallPrompt(event) {
      event.preventDefault()
      setInstallPrompt(event)
    }

    function handleAppInstalled() {
      setInstallPrompt(null)
      setInstallMessage('Enigmas de Natal foi instalado neste dispositivo.')
    }

    window.addEventListener('beforeinstallprompt', handleInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  useEffect(() => {
    if (phase !== 'running') return undefined

    const intervalId = window.setInterval(() => {
      setRemainingSeconds((seconds) => {
        if (seconds <= 1) {
          window.clearInterval(intervalId)
          setPhase('expired')
          return 0
        }

        return seconds - 1
      })
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [phase])

  function drawEnigma() {
    let availableEnigmas = enigmasData.enigmas.filter(
      (enigma) => !usedNumbers.includes(enigma.numero),
    )

    if (availableEnigmas.length === 0) {
      availableEnigmas = enigmasData.enigmas
      setUsedNumbers([])
    }

    const nextEnigma =
      availableEnigmas[Math.floor(Math.random() * availableEnigmas.length)]

    setCurrentEnigma(nextEnigma)
    setUsedNumbers((numbers) => [...numbers, nextEnigma.numero])
    setRemainingSeconds(ROUND_SECONDS)
    setLetter('')
    setPhase('running')
  }

  function revealAnswer() {
    if (phase === 'running') setPhase('revealed')
  }

  function generateLetter() {
    if (phase !== 'revealed' && phase !== 'expired') return

    const randomLetter = alphabet[Math.floor(Math.random() * alphabet.length)]
    setLetter(randomLetter)
    setPhase('letter')
  }

  function markAsWrong() {
    if (phase === 'revealed' || phase === 'expired') setPhase('wrong')
  }

  async function installApp() {
    if (!installPrompt) {
      setInstallMessage(
        'Este navegador não abriu a instalação automática. No iPhone, use Partilhar > Adicionar ao ecrã principal; no Chrome ou Edge, abra o menu e escolha Instalar app.',
      )
      return
    }

    await installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    setInstallPrompt(null)
    setInstallMessage(
      outcome === 'accepted' ? 'Pedido de instalação confirmado.' : '',
    )
  }

  const timerProgress = (remainingSeconds / ROUND_SECONDS) * 100
  const answerRevealed = ['revealed', 'expired', 'letter', 'wrong'].includes(phase)
  const roundComplete = phase === 'letter' || phase === 'wrong'
  const remainingCount = enigmasData.enigmas.length - usedNumbers.length

  return (
    <div className={`app-shell mobile-view-${mobileView}`}>
      <header className="site-header">
        <a className="brand" href="#inicio" aria-label="Enigmas de Natal, início">
          <span className="brand-mark" aria-hidden="true">✳</span>
          <span>ENIGMAS <span className="brand-light">DE NATAL</span></span>
        </a>
        <div className="header-note">
          <span className="header-spark" aria-hidden="true">✦</span>
          <span>Painel do coordenador</span>
        </div>
        <button className="install-button" type="button" onClick={installApp}>
          Instalar app <span aria-hidden="true">↓</span>
        </button>
      </header>

      <main id="inicio" className="main-content">
        <nav className="mobile-tabs" aria-label="Escolher ecrã">
          <button type="button" className={mobileView === 'timer' ? 'active' : ''} onClick={() => setMobileView('timer')} aria-current={mobileView === 'timer' ? 'page' : undefined}>
            <span aria-hidden="true">◷</span> Cronómetro
          </button>
          <button type="button" className={mobileView === 'enigma' ? 'active' : ''} onClick={() => setMobileView('enigma')} aria-current={mobileView === 'enigma' ? 'page' : undefined}>
            <span aria-hidden="true">✧</span> Enigma
          </button>
        </nav>
        {installMessage && (
          <div className="install-message" role="status">
            <p>{installMessage}</p>
            <button
              type="button"
              aria-label="Fechar mensagem de instalação"
              onClick={() => setInstallMessage('')}
            >
              ×
            </button>
          </div>
        )}
        {!currentEnigma && (
          <section className="intro" aria-labelledby="page-title">
            <p className="eyebrow">PAINEL DO COORDENADOR · 400 ENIGMAS</p>
            <h1 id="page-title">Conduz a noite<br /><em>com um bom enigma.</em></h1>
            <p className="intro-copy">
              Sorteia o desafio, acompanha os cinco minutos e revela a resposta
              quando chegar a hora.
            </p>
          </section>
        )}

        <section className="game-layout" aria-label="Painel de enigmas">
          <article className="puzzle-panel" aria-live="polite">
            <div className="panel-topline">
              <span className="round-label">
                {currentEnigma ? `DESAFIO Nº ${currentEnigma.numero}` : 'O DESAFIO DA NOITE'}
              </span>
              <span className="round-count">
                {currentEnigma
                  ? `${remainingCount} por descobrir`
                  : `${enigmasData.enigmas.length} enigmas à espera`}
              </span>
            </div>

            {currentEnigma ? (
              <>
                <h2 className="puzzle-question">{currentEnigma.enigma}</h2>

                <section className="hints" aria-labelledby="hints-title">
                  <h3 id="hints-title"><span aria-hidden="true">✧</span> Pistas</h3>
                  <ol>
                    {currentEnigma.pistas.map((hint, index) => (
                      <li key={`${currentEnigma.numero}-${index}`}>
                        <span className="hint-number">{String(index + 1).padStart(2, '0')}</span>
                        <span>{hint}</span>
                      </li>
                    ))}
                  </ol>
                </section>

                {phase === 'running' && (
                  <button className="show-answer-button" type="button" onClick={revealAnswer}>
                    Ver resposta <span aria-hidden="true">→</span>
                  </button>
                )}

                {answerRevealed && (
                  <div className="answer-reveal">
                    <p className="answer-label">
                      {phase === 'expired' ? 'TEMPO ESGOTADO · A RESPOSTA' : 'A RESPOSTA'}
                    </p>
                    <p>{currentEnigma.resposta}</p>
                  </div>
                )}

                {answerRevealed && !roundComplete && (
                  <div className="answer-actions">
                    <button className="letter-button" type="button" onClick={generateLetter}>
                      Sortear letra <span aria-hidden="true">✦</span>
                    </button>
                    <button className="wrong-button" type="button" onClick={markAsWrong}>
                      Marcar como errada
                    </button>
                  </div>
                )}

                {phase === 'letter' && (
                  <div className="round-result" role="status">
                    <span>Letra sorteada</span>
                    <strong className="letter-result">{letter}</strong>
                  </div>
                )}

                {phase === 'wrong' && (
                  <p className="round-result wrong-result" role="status">
                    Resposta marcada como errada.
                  </p>
                )}

                {roundComplete && (
                  <button className="next-button" type="button" onClick={drawEnigma}>
                    Sortear próximo enigma <span aria-hidden="true">→</span>
                  </button>
                )}
              </>
            ) : (
              <div className="empty-state">
                <span className="empty-star" aria-hidden="true">✳</span>
                <h2>Pronto para começar?</h2>
                <p>Sorteia o primeiro enigma. O cronómetro começa e as três pistas ficam disponíveis para o grupo.</p>
                <button className="draw-button" type="button" onClick={drawEnigma}>
                  Sortear enigma <span aria-hidden="true">→</span>
                </button>
              </div>
            )}
          </article>

          <aside className="timer-panel" aria-label="Temporizador do desafio">
            <p className="timer-kicker">TEMPO PARA PENSAR</p>
            <div
              className={`timer-ring ${remainingSeconds <= 60 && phase === 'running' ? 'timer-urgent' : ''}`}
              style={{ '--timer-progress': `${timerProgress}%` }}
              role="timer"
              aria-label={`${formatTime(remainingSeconds)} restantes`}
            >
              <div className="timer-face">
                <span className="timer-value">{formatTime(remainingSeconds)}</span>
                <span className="timer-caption">
                  {phase === 'running'
                    ? 'a contar'
                    : phase === 'revealed'
                      ? 'resposta revelada'
                      : phase === 'letter'
                        ? 'letra sorteada'
                        : phase === 'wrong'
                          ? 'errada'
                          : phase === 'expired'
                            ? 'terminado'
                            : 'cinco minutos'}
                </span>
              </div>
            </div>
            <p className="timer-note">
              {phase === 'running'
                ? 'Ao fim dos cinco minutos, a resposta aparece automaticamente.'
                : phase === 'idle'
                  ? 'O relógio só começa depois do sorteio.'
                  : 'A resposta está visível. Decide o próximo passo.'}
            </p>
            <div className="seasonal-note">
              <span aria-hidden="true">❄</span>
              <p>Feito para aquecer<br />a noite de inverno.</p>
            </div>
          </aside>
        </section>
      </main>

      <div className="mobile-actions">
        <button type="button" className="mobile-secondary" onClick={() => setMobileView('enigma')}>
          <span aria-hidden="true">✧</span> {currentEnigma ? 'Ver enigma' : 'Preparar enigma'}
        </button>
        <button type="button" className="mobile-primary" onClick={currentEnigma && phase === 'running' ? revealAnswer : currentEnigma && roundComplete ? drawEnigma : currentEnigma ? () => setMobileView('enigma') : drawEnigma}>
          {currentEnigma && phase === 'running' ? 'Revelar resposta' : currentEnigma && roundComplete ? 'Próximo enigma' : currentEnigma ? 'Ver enigma' : 'Sortear enigma'} <span aria-hidden="true">→</span>
        </button>
      </div>

      <footer className="site-footer">
        <span>ENIGMAS DE NATAL</span>
        <span>Uma pergunta de cada vez <span aria-hidden="true">✦</span></span>
      </footer>
    </div>
  )
}

export default App
