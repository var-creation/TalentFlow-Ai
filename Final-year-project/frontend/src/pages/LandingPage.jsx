import React from "react";
import { useNavigate } from "react-router-dom";
import "./LandingPage.css";

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="landing-page">

      {/* ================= NAVBAR ================= */}
      <nav className="landing-navbar">

        {/* Logo */}
        <div className="brand">
          <div className="brand-icon">T</div>
          <span>TalentFlow AI</span>
        </div>

        {/* Navigation Links */}
        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#benefits">Benefits</a>
        </div>

        {/* Navbar Buttons */}
        <div className="nav-actions">

          <button
            className="login-btn"
            onClick={() => navigate("/login")}
          >
            Sign In
          </button>

          <button
            className="nav-get-started"
            onClick={() => navigate("/signup")}
          >
            Get Started
          </button>

        </div>

      </nav>


      {/* ================= HERO SECTION ================= */}
      <section className="hero-section">

        {/* Hero Content */}
        <div className="hero-content">

          <div className="hero-badge">
            <span className="badge-dot"></span>
            AI-Powered Career & Interview Preparation
          </div>

          <h1>
            Prepare Smarter.
            <br />
            <span>Get Hired Faster.</span>
          </h1>

          <p className="hero-description">
            TalentFlow AI helps students prepare for interviews,
            improve their resumes, practice questions, and build
            the confidence they need to succeed in their dream career.
          </p>


          {/* Hero Buttons */}
          <div className="hero-buttons">

            <button
              className="primary-btn"
              onClick={() => navigate("/signup")}
            >
              Get Started
              <span>→</span>
            </button>

            <button
              className="secondary-btn"
              onClick={() => navigate("/login")}
            >
              Sign In
            </button>

          </div>


          {/* Hero Stats */}
          <div className="hero-stats">

            <div className="stat">
              <strong>100+</strong>
              <span>Interview Questions</span>
            </div>

            <div className="stat-divider"></div>

            <div className="stat">
              <strong>AI</strong>
              <span>Powered Assistance</span>
            </div>

            <div className="stat-divider"></div>

            <div className="stat">
              <strong>24/7</strong>
              <span>Practice Anytime</span>
            </div>

          </div>

        </div>


        {/* ================= HERO VISUAL ================= */}
        <div className="hero-visual">

          {/* Dashboard Preview */}
          <div className="dashboard-card">

            {/* Dashboard Header */}
            <div className="dashboard-top">

              <div className="window-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>

              <div className="dashboard-title">
                TalentFlow AI Dashboard
              </div>

            </div>


            {/* Dashboard Body */}
            <div className="dashboard-body">

              <div className="welcome-small">
                Welcome back 👋
              </div>

              <h3>
                Your Career
                <br />
                Preparation
              </h3>


              {/* Progress */}
              <div className="progress-section">

                <div className="progress-header">
                  <span>Preparation Progress</span>
                  <strong>78%</strong>
                </div>

                <div className="progress-bar">
                  <div className="progress-fill"></div>
                </div>

              </div>


              {/* Mini Cards */}
              <div className="dashboard-cards">

                <div className="mini-card">

                  <div className="mini-icon blue">
                    ✓
                  </div>

                  <div>
                    <strong>Interview Prep</strong>
                    <small>85% Ready</small>
                  </div>

                </div>


                <div className="mini-card">

                  <div className="mini-icon purple">
                    AI
                  </div>

                  <div>
                    <strong>AI Practice</strong>
                    <small>12 Sessions</small>
                  </div>

                </div>

              </div>


              {/* Practice Button */}
              <button className="practice-btn">
                Start Practice →
              </button>

            </div>

          </div>


          {/* ================= FLOATING SCORE CARD ================= */}

          <div className="floating-card score-card">

            <div className="floating-icon">
              ★
            </div>

            <div>
              <small>Interview Score</small>
              <strong>92%</strong>
            </div>

          </div>


          {/* ================= FLOATING FEEDBACK CARD ================= */}

          <div className="floating-card feedback-card">

            <div className="check-circle">
              ✓
            </div>

            <div>
              <strong>Great Performance!</strong>
              <small>Keep improving 🚀</small>
            </div>

          </div>

        </div>

      </section>


      {/* ================= TRUST / HIGHLIGHTS ================= */}
      <section className="trust-section">

        <p>
          Everything you need to become interview-ready
        </p>

        <div className="trust-items">

          <span>🎯 Focused Preparation</span>

          <span>🤖 AI Assistance</span>

          <span>📊 Performance Tracking</span>

          <span>💼 Career Ready</span>

        </div>

      </section>


      {/* ================= FEATURES SECTION ================= */}
      <section
        className="features-section"
        id="features"
      >

        <div className="section-heading">

          <span className="section-label">
            POWERFUL FEATURES
          </span>

          <h2>
            Everything you need to
            <span> prepare with confidence.</span>
          </h2>

          <p>
            Practice, analyze and improve your interview skills
            with powerful AI-driven tools built for students.
          </p>

        </div>


        {/* Feature Cards */}
        <div className="features-grid">

          {/* Feature 1 */}
          <div className="feature-card">

            <div className="feature-icon blue-icon">
              🤖
            </div>

            <h3>
              AI Interview Practice
            </h3>

            <p>
              Practice realistic interview questions and
              improve your answers with intelligent AI assistance.
            </p>

            <a href="#how-it-works">
              Learn more →
            </a>

          </div>


          {/* Feature 2 */}
          <div className="feature-card">

            <div className="feature-icon purple-icon">
              📄
            </div>

            <h3>
              Resume Analysis
            </h3>

            <p>
              Analyze your resume and identify areas that
              can be improved for better career opportunities.
            </p>

            <a href="#how-it-works">
              Learn more →
            </a>

          </div>


          {/* Feature 3 */}
          <div className="feature-card">

            <div className="feature-icon green-icon">
              📊
            </div>

            <h3>
              Performance Tracking
            </h3>

            <p>
              Track your preparation progress and understand
              your strengths and areas for improvement.
            </p>

            <a href="#how-it-works">
              Learn more →
            </a>

          </div>


          {/* Feature 4 */}
          <div className="feature-card">

            <div className="feature-icon orange-icon">
              💡
            </div>

            <h3>
              Smart Feedback
            </h3>

            <p>
              Get useful feedback and personalized suggestions
              to make your interview answers stronger.
            </p>

            <a href="#how-it-works">
              Learn more →
            </a>

          </div>

        </div>

      </section>


      {/* ================= HOW IT WORKS ================= */}
      <section
        className="how-section"
        id="how-it-works"
      >

        <div className="section-heading">

          <span className="section-label">
            HOW IT WORKS
          </span>

          <h2>
            Your journey to
            <span> interview success.</span>
          </h2>

          <p>
            A simple four-step process to help you
            become confident and interview-ready.
          </p>

        </div>


        <div className="steps-container">

          {/* Step 1 */}
          <div className="step">

            <div className="step-number">
              01
            </div>

            <h3>
              Create Your Account
            </h3>

            <p>
              Sign up and create your personalized
              interview preparation profile.
            </p>

          </div>


          <div className="step-line"></div>


          {/* Step 2 */}
          <div className="step">

            <div className="step-number">
              02
            </div>

            <h3>
              Practice Interviews
            </h3>

            <p>
              Practice technical, HR and role-specific
              interview questions.
            </p>

          </div>


          <div className="step-line"></div>


          {/* Step 3 */}
          <div className="step">

            <div className="step-number">
              03
            </div>

            <h3>
              Analyze Performance
            </h3>

            <p>
              Understand your strengths and identify
              areas that need improvement.
            </p>

          </div>


          <div className="step-line"></div>


          {/* Step 4 */}
          <div className="step">

            <div className="step-number">
              04
            </div>

            <h3>
              Become Interview Ready
            </h3>

            <p>
              Build confidence and approach your next
              interview with better preparation.
            </p>

          </div>

        </div>

      </section>


      {/* ================= BENEFITS SECTION ================= */}
      <section
        className="features-section"
        id="benefits"
      >

        <div className="section-heading">

          <span className="section-label">
            WHY TALENTFLOW AI
          </span>

          <h2>
            Turn preparation into
            <span> confidence.</span>
          </h2>

          <p>
            TalentFlow AI brings your interview preparation
            journey together in one simple platform.
          </p>

        </div>


        <div className="features-grid">

          <div className="feature-card">

            <div className="feature-icon blue-icon">
              🎯
            </div>

            <h3>
              Personalized Preparation
            </h3>

            <p>
              Prepare according to your skills, career goals,
              resume and interview requirements.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon purple-icon">
              ⚡
            </div>

            <h3>
              Save Preparation Time
            </h3>

            <p>
              Access important preparation tools from one
              platform instead of using multiple resources.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon green-icon">
              📈
            </div>

            <h3>
              Track Your Growth
            </h3>

            <p>
              Monitor your progress and continuously improve
              your interview performance.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon orange-icon">
              🚀
            </div>

            <h3>
              Build Career Confidence
            </h3>

            <p>
              Practice consistently and become more confident
              before facing real interviews.
            </p>

          </div>

        </div>

      </section>


      {/* ================= FINAL CTA ================= */}
      <section className="cta-section">

        <div className="cta-content">

          <span className="section-label light">
            READY TO START?
          </span>

          <h2>
            Your next interview
            <br />
            starts with preparation.
          </h2>

          <p>
            Start preparing today with TalentFlow AI and take
            one step closer to your dream career.
          </p>


          <button
            className="cta-button"
            onClick={() => navigate("/signup")}
          >
            Get Started Free
            <span>→</span>
          </button>

        </div>

      </section>


      {/* ================= FOOTER ================= */}
      <footer className="footer">

        <div className="footer-brand">

          <div className="brand">

            <div className="brand-icon">
              T
            </div>

            <span>
              TalentFlow AI
            </span>

          </div>

          <p>
            Helping students prepare smarter,
            build confidence and move closer
            to their dream careers.
          </p>

        </div>


        {/* Footer Links */}
        <div className="footer-links">

          <a href="#features">
            Features
          </a>

          <a href="#how-it-works">
            How It Works
          </a>

          <a href="#benefits">
            Benefits
          </a>

          <button
            onClick={() => navigate("/login")}
          >
            Sign In
          </button>

          <button
            onClick={() => navigate("/signup")}
          >
            Sign Up
          </button>

        </div>


        {/* Copyright */}
        <div className="footer-bottom">
          © 2026 TalentFlow AI. All rights reserved.
        </div>

      </footer>

    </div>
  );
};

export default LandingPage;