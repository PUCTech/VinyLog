import { useEffect, useState } from 'react'
import LandingHeader from '../components/landing/LandingHeader'
import Hero from '../components/landing/Hero'
import Features from '../components/landing/Features'
import AuthCard from '../components/landing/AuthCard'
import Footer from '../components/landing/Footer'


function Landing({ login = false }) {
  const [aba, setAba] = useState(login ? 'entrar' : 'criar')
  useEffect(() => {
    if (login) document.getElementById('entrar')?.scrollIntoView()
  }, [login])
  return (
    <>
      <LandingHeader onLogin={() => setAba('entrar')} />
      <Hero onRegister={() => setAba('criar')} />
      <Features />
      <AuthCard aba={aba} setAba={setAba} />
      <Footer />
    </>
  )
}

export default Landing
