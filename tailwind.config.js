/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0A0E1A',
          secondary: '#111827',
          card: '#1C2333',
          ocean: '#0D1117'
        },
        border: { DEFAULT: '#2D3748' },
        gold: '#C8A84B',
        text: {
          primary: '#F7FAFC',
          secondary: '#A0AEC0'
        },
        profit: '#48BB78',
        loss: '#FC8181',
        city: {
          london: '#2B4C7E',
          geneva: '#4A5568',
          singapore: '#744210',
          dubai: '#7B341E',
          houston: '#652B19'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
      fontSize: {
        micro: '10px',
        data: '12px',
        body: '14px',
        ui: '16px',
        h: '20px',
        H: '28px',
        cinema: '48px'
      },
      boxShadow: {
        card: '0 4px 24px rgba(0,0,0,0.4)',
        profit: '0 0 10px rgba(72,187,120,0.35)',
        loss: '0 0 10px rgba(252,129,129,0.35)'
      },
      keyframes: {
        dealIn: {
          '0%': { opacity: 0, transform: 'translateY(20px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' }
        },
        pulseGold: {
          '0%,100%': { boxShadow: '0 0 0 rgba(200,168,75,0.0)' },
          '50%': { boxShadow: '0 0 18px rgba(200,168,75,0.5)' }
        },
        heartbeat: {
          '0%,100%': { transform: 'scaleX(1)' },
          '50%': { transform: 'scaleX(1.02)' }
        }
      },
      animation: {
        dealIn: 'dealIn 300ms ease-out both',
        pulseGold: 'pulseGold 2.4s ease-in-out infinite',
        heartbeat: 'heartbeat 1.2s ease-in-out infinite'
      }
    }
  },
  plugins: []
}
