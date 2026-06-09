/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Light cream/green/gold theme.
        bg: {
          primary: '#F5EEDC',   // cream page background
          secondary: '#EBE0C6', // parchment — secondary surfaces / hover
          card: '#FCF8EE',      // warm near-white card
          ocean: '#E3E9DB'      // soft sage backdrop (world/city map gutters)
        },
        border: { DEFAULT: '#D9CDAC' },
        gold: '#A07D18',        // deep antique gold — accents, key numbers
        green: {
          DEFAULT: '#1F5C3A',   // brand green — headings, structure, primary
          deep: '#143F28',
          bright: '#2E7D4F'
        },
        text: {
          primary: '#17271B',   // near-black deep green
          secondary: '#586A5B'  // muted green-grey
        },
        profit: '#1F7A43',
        loss: '#BE3A2B',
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
        card: '0 6px 22px -8px rgba(90,74,30,0.22)',
        profit: '0 0 10px rgba(31,122,67,0.30)',
        loss: '0 0 10px rgba(190,58,43,0.30)'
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
