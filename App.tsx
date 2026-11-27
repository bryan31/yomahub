import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ProjectsMarquee from './components/ProjectsMarquee';
import ProjectsGrid from './components/ProjectsGrid';
import Footer from './components/Footer';

function App() {
  return (
    <div className="app">
      {/* One soft glow behind the page; ProjectsGrid tints it with the project on stage. */}
      <div id="backdrop" className="backdrop" aria-hidden="true" />
      <Navbar />

      <main>
        <Hero />
        <ProjectsMarquee />
        <ProjectsGrid />
        <Footer />
      </main>
    </div>
  );
}

export default App;
