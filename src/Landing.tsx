import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Flame, Wrench, Search, Zap, MessageCircle, Star, CheckCircle, Shield, HandMetal } from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      const nav = document.querySelector('.lnavbar');
      if (window.scrollY > 20) nav?.classList.add('scrolled');
      else nav?.classList.remove('scrolled');
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div style={{ backgroundColor: '#09090b', color: '#fff', minHeight: '100vh', fontFamily: "'Inter', sans-serif", overflowX: 'hidden' }}>
      <style>{`
        .bg-aurora {
          position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
          z-index: 0; background: #09090b; overflow: hidden; pointer-events: none;
        }
        .aurora-blob {
          position: absolute; border-radius: 50%; filter: blur(100px); opacity: 0.5;
          animation: float 20s infinite alternate cubic-bezier(0.4, 0, 0.2, 1);
        }
        .blob-1 { top: -10%; left: -10%; width: 50vw; height: 50vw; background: rgba(255, 113, 49, 0.15); }
        .blob-2 { bottom: -10%; right: -10%; width: 60vw; height: 60vw; background: rgba(242, 18, 121, 0.15); animation-delay: -10s; }
        .blob-3 { top: 40%; left: 30%; width: 40vw; height: 40vw; background: rgba(255, 77, 148, 0.1); animation-delay: -5s; }
        
        @keyframes float {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(10%, 15%) scale(1.2); }
        }

        .lnavbar {
          position: fixed; top: 0; left: 0; width: 100%; padding: 20px 0; z-index: 100;
          transition: all 0.3s;
        }
        .lnavbar.scrolled {
          background: rgba(9, 9, 11, 0.8); backdrop-filter: blur(20px);
          border-bottom: 1px solid rgba(255,255,255,0.05); padding: 12px 0;
        }
        .lbtn {
          display: inline-flex; justify-content: center; align-items: center; gap: 8px;
          padding: 16px 36px; border-radius: 100px; font-size: 16px; font-weight: 800; text-decoration: none;
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); cursor: pointer; border: none; font-family: 'Inter', sans-serif;
        }
        .lbtn-grad {
          background: linear-gradient(135deg, #ff7131 0%, #f21279 100%); color: #fff;
          box-shadow: 0 10px 30px rgba(242, 18, 121, 0.4); border: 1px solid rgba(255,113,49,0.5);
        }
        .lbtn-grad:hover { transform: translateY(-4px) scale(1.02); box-shadow: 0 15px 40px rgba(242, 18, 121, 0.6); }

        .lbtn-outline {
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.2); color: #fff;
          backdrop-filter: blur(10px);
        }
        .lbtn-outline:hover { background: rgba(255,255,255,0.1); transform: translateY(-2px); }

        .mockup-frame {
          position: relative; width: 340px; height: 690px; background: #000; border-radius: 48px; padding: 12px;
          box-shadow: 0 0 0 4px #222, 0 40px 80px rgba(0,0,0,0.8), 0 0 120px rgba(242,18,121,0.3);
          filter: drop-shadow(0 0 30px rgba(255,113,49,0.2));
          transform: rotateY(-12deg) rotateX(6deg); transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
          animation: float-mockup 6s infinite ease-in-out alternate;
          margin: 0 auto;
        }
        @keyframes float-mockup {
          0% { transform: translateY(0) rotateY(-12deg) rotateX(6deg); }
          100% { transform: translateY(-15px) rotateY(-8deg) rotateX(2deg); }
        }
        .mockup-frame:hover { transform: rotateY(0deg) rotateX(0deg) scale(1.05); animation-play-state: paused; z-index: 50; }
        .mockup-dynamic { width: 100%; height: 100%; border-radius: 36px; border: none; background: #0e0f10; overflow: hidden; pointer-events: none; }
        .mockup-frame:hover .mockup-dynamic { pointer-events: auto; }

        .mockup-tag {
          position: absolute; background: rgba(20,20,22,0.8); backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.1); padding: 12px 20px; border-radius: 20px; font-weight: 700;
          font-family: 'Outfit', sans-serif; display: flex; align-items: center; gap: 10px;
          box-shadow: 0 10px 20px rgba(0,0,0,0.3); z-index: 10; animation: float 4s infinite alternate ease-in-out;
        }
        
        .t-grad {
          background: linear-gradient(135deg, #ff9a66, #ff4d94); -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        }
        
        .section-title {
          font-family: 'Outfit', sans-serif; font-size: clamp(32px, 5vw, 48px); font-weight: 900; text-align: center; margin-bottom: 16px;
        }
        .section-subtitle {
          text-align: center; color: rgba(255,255,255,0.6); font-size: 18px; max-width: 600px; margin: 0 auto 60px; line-height: 1.6;
        }

        .feature-card {
          background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); border-radius: 24px; padding: 32px;
          transition: all 0.3s ease; position: relative; overflow: hidden;
        }
        .feature-card:hover {
          background: rgba(255,255,255,0.06); transform: translateY(-5px); border-color: rgba(255,113,49,0.3);
          box-shadow: 0 10px 30px rgba(242,18,121,0.1);
        }
        .feature-icon-wrapper {
          width: 56px; height: 56px; border-radius: 16px; display: flex; align-items: center; justify-content: center;
          background: linear-gradient(135deg, rgba(255,113,49,0.2) 0%, rgba(242,18,121,0.2) 100%); margin-bottom: 24px;
          color: #ff7131; border: 1px solid rgba(255,113,49,0.3);
        }

        .plan-card {
          background: rgba(20,20,22,0.6); border: 1px solid rgba(255,255,255,0.05); border-radius: 32px; padding: 40px;
          backdrop-filter: blur(10px); transition: all 0.3s ease; display: flex; flex-direction: column;
        }
        .plan-card.popular {
          border-color: rgba(242,18,121,0.5); background: linear-gradient(180deg, rgba(242,18,121,0.05) 0%, rgba(20,20,22,0.8) 100%);
          transform: scale(1.05); box-shadow: 0 20px 50px rgba(242,18,121,0.15);
        }
        .plan-card:hover { transform: translateY(-5px); }
        .plan-card.popular:hover { transform: scale(1.05) translateY(-5px); }
        
        .testimonial-card {
          background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05); border-radius: 24px; padding: 32px;
        }

        .neon-border {
          position: relative;
        }
        .neon-border::before {
          content: ''; position: absolute; inset: -2px; border-radius: inherit; z-index: -1;
          background: linear-gradient(135deg, #ff7131, #f21279); filter: blur(10px); opacity: 0; transition: opacity 0.3s;
        }
        .neon-border:hover::before { opacity: 0.5; }

        @media (max-width: 992px) {
          .mockup-tag { display: none; }
          .hero-grid { grid-template-columns: 1fr !important; text-align: center; gap: 60px !important; }
          .hero-text-wrapper { margin: 0 auto; align-items: center; display: flex; flex-direction: column; }
          .hero-buttons { justify-content: center; }
          .plan-card.popular { transform: none; }
          .plan-card.popular:hover { transform: translateY(-5px); }
        }
      `}</style>

      <div className="bg-aurora">
        <div className="aurora-blob blob-1"></div>
        <div className="aurora-blob blob-2"></div>
        <div className="aurora-blob blob-3"></div>
      </div>

      <nav className="lnavbar">
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 26, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
            <div style={{ position: 'relative', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               <Flame size={32} color="#ff7131" strokeWidth={2.5} style={{ filter: "drop-shadow(0 0 10px rgba(255,113,49,0.8))" }} />
               <Wrench size={16} color="#fff" strokeWidth={3} style={{ position: 'absolute', top: 12, transform: 'rotate(-45deg)' }} />
            </div>
            SERVIX
          </div>
          <button onClick={() => navigate('/app')} className="lbtn lbtn-outline" style={{ padding: '10px 24px' }}>Entrar com celular</button>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section style={{ position: 'relative', paddingTop: 160, paddingBottom: 100, minHeight: '100vh', display: 'flex', alignItems: 'center', zIndex: 1 }}>
        <div className="hero-grid" style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 40, alignItems: 'center', width: '100%' }}>
          <div className="hero-text-wrapper" style={{ maxWidth: 650 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'rgba(255,113,49,0.1)', border: '1px solid rgba(255,113,49,0.3)', borderRadius: 100, color: '#ff9a66', fontSize: 13, fontWeight: 700, marginBottom: 24, textTransform: 'uppercase', letterSpacing: 1, boxShadow: '0 0 20px rgba(255,113,49,0.15)' }}>
              <Zap size={14} /> Soluções rápidas e eficazes
            </div>
            <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 'clamp(44px, 6vw, 84px)', lineHeight: 1.05, fontWeight: 900, marginBottom: 24, letterSpacing: -2 }}>
              Serviços na <br/>
              <span className="t-grad" style={{ display: 'inline-block', paddingBottom: 10 }}>palma da mão</span>
            </h1>
            <p style={{ fontSize: 19, color: 'rgba(255,255,255,0.7)', marginBottom: 40, lineHeight: 1.6, fontWeight: 400 }}>
              Conecte-se com os melhores profissionais da sua região. Deslize, negocie pelo chat e resolva seus problemas sem intermediários. Explore o app interativo ao lado!
            </p>
            <div className="hero-buttons" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/app')} className="lbtn lbtn-grad neon-border">
                Testar App Agora <ArrowRight size={20} />
              </button>
            </div>
            <div style={{ marginTop: 40, display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ display: 'flex' }}>
                 <img src="https://ui-avatars.com/api/?name=Carla&background=f21279&color=fff&size=100" style={{ width: 44, height: 44, borderRadius: '50%', border: '2px solid #09090b', zIndex: 3 }} />
                 <img src="https://ui-avatars.com/api/?name=João&background=ff7131&color=fff&size=100" style={{ width: 44, height: 44, borderRadius: '50%', border: '2px solid #09090b', marginLeft: -14, zIndex: 2 }} />
                 <img src="https://ui-avatars.com/api/?name=Mari&background=10b981&color=fff&size=100" style={{ width: 44, height: 44, borderRadius: '50%', border: '2px solid #09090b', marginLeft: -14, zIndex: 1 }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', color: '#ffb800', gap: 2, marginBottom: 4 }}>
                  <Star size={14} fill="currentColor" stroke="none" />
                  <Star size={14} fill="currentColor" stroke="none" />
                  <Star size={14} fill="currentColor" stroke="none" />
                  <Star size={14} fill="currentColor" stroke="none" />
                  <Star size={14} fill="currentColor" stroke="none" />
                </div>
                <p style={{ margin: 0, fontSize: 13, opacity: 0.8 }}><strong style={{ color: '#fff' }}>+12k</strong> usuários satisfeitos</p>
              </div>
            </div>
          </div>

          <div style={{ position: 'relative', width: '100%', perspective: 1000, margin: '0 auto', display: 'flex', justifyContent: 'center' }}>
            <div className="mockup-tag" style={{ top: '15%', right: '-5%', animationDelay: '-1s' }}>
              <div style={{ background: 'linear-gradient(135deg, #ff7131, #f21279)', color: '#fff', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><HandMetal size={18} /></div>
              Deslize Fácil
            </div>
            <div className="mockup-tag" style={{ bottom: '25%', left: '-15%', animationDelay: '-2s' }}>
              <div style={{ background: 'linear-gradient(135deg, #ff7131, #f21279)', color: '#fff', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MessageCircle size={18} /></div>
              Chat Imediato
            </div>
            
            <div className="mockup-frame">
              <iframe src="/app" className="mockup-dynamic" title="Servix App"></iframe>
            </div>
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section style={{ padding: '120px 0', position: 'relative', zIndex: 2 }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
          <h2 className="section-title">Como <span className="t-grad">Funciona</span></h2>
          <p className="section-subtitle">Tudo que você precisa em apenas 3 passos simples. Esqueça sistemas complicados.</p>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32, marginTop: 40 }}>
            <div className="feature-card">
              <div className="feature-icon-wrapper"><Search size={28} /></div>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 24, marginBottom: 12 }}>1. Busque ou Deslize</h3>
              <p style={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>Navegue por perfis de profissionais na sua região usando nossa interface de cards interativos, no estilo Tinder.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrapper"><CheckCircle size={28} /></div>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 24, marginBottom: 12 }}>2. Dê o Match</h3>
              <p style={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>Curtiu o perfil e as avaliações? Basta aceitar e se conectar imediatamente com o prestador de serviço.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrapper"><MessageCircle size={28} /></div>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 24, marginBottom: 12 }}>3. Converse e Feche</h3>
              <p style={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>Utilize o chat integrado para negociar os detalhes, combinar horários e finalizar o serviço com segurança.</p>
            </div>
          </div>
        </div>
      </section>

      {/* PLANOS */}
      <section style={{ padding: '120px 0', position: 'relative', zIndex: 2, background: 'linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(242,18,121,0.03) 50%, rgba(9,9,11,0) 100%)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
          <h2 className="section-title">Escolha seu <span className="t-grad">Plano</span></h2>
          <p className="section-subtitle">O Servix tem opções perfeitas tanto para quem busca serviços quanto para quem quer oferecer seus talentos.</p>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 32, alignItems: 'center', marginTop: 60 }}>
            {/* Free */}
            <div className="plan-card">
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 24, color: '#fff', marginBottom: 8 }}>Básico</h3>
              <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: 24 }}>Para clientes buscando profissionais</p>
              <div style={{ fontSize: 48, fontWeight: 900, fontFamily: "'Outfit', sans-serif", marginBottom: 32 }}>Grátis</div>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 40px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.8)' }}><CheckCircle size={18} color="#ff7131" /> Deslizar perfis ilimitado</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.8)' }}><CheckCircle size={18} color="#ff7131" /> Chat direto com profissionais</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.8)' }}><CheckCircle size={18} color="#ff7131" /> Geolocalização básica</li>
              </ul>
              <button className="lbtn lbtn-outline" style={{ width: '100%', marginTop: 'auto' }}>Criar Conta Grátis</button>
            </div>

            {/* Pro - Popular */}
            <div className="plan-card popular neon-border">
              <div style={{ position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(135deg, #ff7131, #f21279)', padding: '6px 16px', borderRadius: 100, fontSize: 13, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>Mais Assinado</div>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 24, color: '#fff', marginBottom: 8 }}>Profissional Pro</h3>
              <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: 24 }}>Para divulgar seus serviços ao máximo</p>
              <div style={{ fontSize: 48, fontWeight: 900, fontFamily: "'Outfit', sans-serif", marginBottom: 32 }}>R$ 49<span style={{ fontSize: 16, color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>/mês</span></div>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 40px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.9)' }}><CheckCircle size={18} color="#f21279" /> Perfil com selo Verificado</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.9)' }}><CheckCircle size={18} color="#f21279" /> Aparição prioritária na busca</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.9)' }}><CheckCircle size={18} color="#f21279" /> Receba mensagens diretas</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.9)' }}><CheckCircle size={18} color="#f21279" /> Galeria de portfólio</li>
              </ul>
              <button className="lbtn lbtn-grad" style={{ width: '100%', marginTop: 'auto' }}>Assinar Pro</button>
            </div>

            {/* Premium */}
            <div className="plan-card">
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 24, color: '#fff', marginBottom: 8 }}>Premium</h3>
              <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: 24 }}>Para grandes autônomos e equipes</p>
              <div style={{ fontSize: 48, fontWeight: 900, fontFamily: "'Outfit', sans-serif", marginBottom: 32 }}>R$ 99<span style={{ fontSize: 16, color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>/mês</span></div>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 40px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.8)' }}><CheckCircle size={18} color="#ff7131" /> Tudo do plano Pro</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.8)' }}><CheckCircle size={18} color="#ff7131" /> Destaque absoluto regional</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.8)' }}><CheckCircle size={18} color="#ff7131" /> Badge Ouro exclusivo</li>
              </ul>
              <button className="lbtn lbtn-outline" style={{ width: '100%', marginTop: 'auto' }}>Assinar Premium</button>
            </div>
          </div>
        </div>
      </section>

      {/* AVALIAÇOES */}
      <section style={{ padding: '120px 0', position: 'relative', zIndex: 2 }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
          <h2 className="section-title">O que <span className="t-grad">dizem</span> sobre nós</h2>
          <p className="section-subtitle">Depoimentos reais de quem já resolveu seus problemas rápidos com a Servix.</p>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, marginTop: 40 }}>
            <div className="testimonial-card">
              <div style={{ display: 'flex', gap: 4, color: '#ffb800', marginBottom: 16 }}>
                <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" />
              </div>
              <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, lineHeight: 1.6, marginBottom: 24, fontStyle: 'italic' }}>"Sensacional! Meu chuveiro queimou no domingo de noite, abri o Servix, dei match com um eletricista que estava a 2km e ele veio em 20 min."</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src="https://ui-avatars.com/api/?name=Lucas+M&background=random" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                <div>
                  <div style={{ fontWeight: 700 }}>Lucas Moreira</div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Cliente Servix</div>
                </div>
              </div>
            </div>

            <div className="testimonial-card">
              <div style={{ display: 'flex', gap: 4, color: '#ffb800', marginBottom: 16 }}>
                <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" />
              </div>
              <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, lineHeight: 1.6, marginBottom: 24, fontStyle: 'italic' }}>"Como encanador desempregado, a Servix mudou minha rotina. Assinei o plano Pro e chove de pedido usando a localização perto de mim."</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src="https://ui-avatars.com/api/?name=Roberto+S&background=random" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                <div>
                  <div style={{ fontWeight: 700 }}>Roberto Silva</div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Encanador (Plano Pro)</div>
                </div>
              </div>
            </div>

            <div className="testimonial-card">
              <div style={{ display: 'flex', gap: 4, color: '#ffb800', marginBottom: 16 }}>
                <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" /> <Star size={18} fill="currentColor" />
              </div>
              <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, lineHeight: 1.6, marginBottom: 24, fontStyle: 'italic' }}>"É tipo o Tinder, mas de serviço útil kkk! Muito prático você ficar vendo quem tá perto e deslizar. A interface é linda e o chat é super rápido."</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src="https://ui-avatars.com/api/?name=Amanda+Costa&background=random" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                <div>
                  <div style={{ fontWeight: 700 }}>Amanda Costa</div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Design Gráfico</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section style={{ padding: '80px 24px', position: 'relative', zIndex: 2, textAlign: 'center' }}>
        <div style={{ maxWidth: 800, margin: '0 auto', background: 'linear-gradient(135deg, rgba(255,113,49,0.1), rgba(242,18,121,0.1))', border: '1px solid rgba(242,18,121,0.3)', borderRadius: 40, padding: 60 }}>
          <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 40, fontWeight: 900, marginBottom: 24 }}>Pronto para simplificar sua vida?</h2>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.7)', marginBottom: 40 }}>Entre agora pelo nosso app interativo e veja a mágica acontecer.</p>
          <button onClick={() => navigate('/app')} className="lbtn lbtn-grad">
            Testar Servix Agora <ArrowRight size={20} />
          </button>
        </div>
      </section>

      <footer style={{ padding: '60px 0 40px', borderTop: '1px solid rgba(255,255,255,0.05)', textAlign: 'center', position: 'relative', zIndex: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#fff', fontSize: 20, fontWeight: 900, fontFamily: "'Outfit', sans-serif", marginBottom: 24 }}>
          <Flame size={24} color="#ff7131" /> SERVIX
        </div>
        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14 }}>
          &copy; 2026 Servix Ltda. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}

