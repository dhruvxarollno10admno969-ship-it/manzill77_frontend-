import "../App.css";

import Hero from "../components/pages/Hero/Hero";
import Service from "../components/pages/Service";
import About from "../components/pages/About";
import Testimonials from "../components/pages/Testimonials";
import Fleet from "./Fleet";
import Contact from "./Contact";

function Home() {
  return (
    <>
      <Hero />
      <Service />
      <About />
      <Fleet />
      <Testimonials />
      <Contact />
    </>
  );
}

export default Home;
