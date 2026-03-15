import { useState, useRef, useEffect } from 'react';

const API = '/api/orders';

export default function Chat({ customer, setCustomer }) {
  const [messages, setMessages] = useState([
    {
      id: '1', role: 'bot',
      text: 'Namaste! 🙏 Welcome to our shop!\n\nPlease choose your language / कृपया अपनी भाषा चुनें:\n\n1️⃣ English\n2️⃣ Hindi\n3️⃣ Hinglish',
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);
  const [step, setStep] = useState('language'); // 'language' | 'name' | 'phone' | 'chat'
  const [tempLanguage, setTempLanguage] = useState('');
  const [tempName, setTempName] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addMessage = (role, text, extra = {}) => {
    setMessages(prev => [...prev, { id: Date.now().toString(), role, text, ...extra }]);
  };

  // Handle customer details collection
  const handleCustomerSetup = (text) => {
    if (step === 'language') {
      const inputLower = text.trim().toLowerCase();
      let selectedLang = '';
      if (inputLower.includes('english') || inputLower === '1') selectedLang = 'English';
      else if (inputLower.includes('hindi') || inputLower === '2') selectedLang = 'Hindi';
      else if (inputLower.includes('hinglish') || inputLower === '3') selectedLang = 'Hinglish';
      
      if (!selectedLang) {
        addMessage('bot', 'Please reply with:\n1 for English\n2 for Hindi\n3 for Hinglish');
        return;
      }
      setTempLanguage(selectedLang);
      setStep('name');
      
      // Reply in the chosen language
      if (selectedLang === 'English') addMessage('bot', 'Great! Please share your name to get started.');
      if (selectedLang === 'Hindi') addMessage('bot', 'बहुत बढ़िया! शुरू करने के लिए कृपया अपना नाम बताएं।');
      if (selectedLang === 'Hinglish') addMessage('bot', 'Badhiya! Shuru karne ke liye apna naam bataiye.');
      
    } else if (step === 'name') {
      if (text.trim().length < 2) {
        addMessage('bot', tempLanguage === 'Hindi' ? 'कृपया सही नाम दर्ज करें।' : 'Please enter a valid name.');
        return;
      }
      setTempName(text.trim());
      setStep('phone');
      
      if (tempLanguage === 'Hindi') addMessage('bot', `आपसे मिलकर अच्छा लगा, ${text.trim()}! 😊\n\nकृपया अपना फोन नंबर बताएं:`);
      else if (tempLanguage === 'Hinglish') addMessage('bot', `Nice to meet you, ${text.trim()}! 😊\n\nApna phone number share karein:`);
      else addMessage('bot', `Nice to meet you, ${text.trim()}! 😊\n\nPlease share your phone number:`);

    } else if (step === 'phone') {
      const phone = text.trim().replace(/\D/g, '');
      if (phone.length !== 10) {
        addMessage('bot', tempLanguage === 'Hindi' ? 'कृपया 10 अंकों का सही नंबर दर्ज करें।' : 'Please enter a valid 10-digit phone number.');
        return;
      }
      const newCustomer = { name: tempName, phone, language: tempLanguage };
      setCustomer(newCustomer);
      setStep('chat');
      
      if (tempLanguage === 'Hindi') addMessage('bot', `✅ धन्यवाद ${tempName}!\n\nअब आप अपना ऑर्डर बता सकते हैं!\n\nउदाहरण: "2 चावल और 1 चीनी"`);
      else if (tempLanguage === 'Hinglish') addMessage('bot', `✅ Done ${tempName}!\n\nAb aap apna order bhej sakte hain!\n\nExample: "2 rice aur 1 soap"`);
      else addMessage('bot', `✅ Great! You're all set, ${tempName}!\n\nNow tell me what you'd like to order!\n\nExample: "2 rice and 1 sugar"`);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput('');
    addMessage('user', text);

    // Collect customer details first
    if (step !== 'chat') {
      handleCustomerSetup(text);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          customerName: customer?.name,
          customerPhone: customer?.phone,
          customerLanguage: customer?.language,
        }),
      });
      const data = await res.json();

      if (data.type === 'chat') {
        addMessage('bot', data.reply);
      } else if (data.type === 'catalog') {
        const catalogMsg = customer?.language === 'Hindi' 
          ? '📦 हमारा पूरा कैटलॉग देखने के लिए "Products" टैब चेक करें!' 
          : customer?.language === 'Hinglish'
          ? '📦 Hamara poora catalog dekhne ke liye "Products" tab check karein!'
          : '📦 Check the Products tab to see our full catalog!';
        addMessage('bot', catalogMsg);
      } else if (data.type === 'order') {
        setPendingOrder({ items: data.items, total: data.total });
        
        const isHi = customer?.language === 'Hindi';
        const isHinglish = customer?.language === 'Hinglish';
        
        let summary = isHi ? `🛒 यह रहा आपका ऑर्डर:\n\n` : isHinglish ? `🛒 Yeh raha aapka order:\n\n` : `🛒 Here's your order:\n\n`;
        
        data.items.forEach(item => {
          summary += `• ${item.name} x${item.quantity} = ₹${(item.price * item.quantity).toFixed(2)}\n`;
        });
        
        summary += isHi ? `\nकुल राशि: ₹${data.total.toFixed(2)}` : isHinglish ? `\nTotal rashi: ₹${data.total.toFixed(2)}` : `\nTotal: ₹${data.total.toFixed(2)}`;
        
        if (data.notFound?.length > 0) {
          summary += isHi ? `\n\n⚠️ उपलब्ध नहीं है: ${data.notFound.join(', ')}` : isHinglish ? `\n\n⚠️ Available nahi hai: ${data.notFound.join(', ')}` : `\n\n⚠️ Not found: ${data.notFound.join(', ')}`;
        }
        
        summary += isHi ? '\n\nकन्फर्म करने के लिए ऑर्डेर कन्फर्म दबाएं या कैंसल करें।' : isHinglish ? '\n\nConfirm karne ke liye YES reply karein ya NO cancel karne ke liye.' : '\n\nReply YES to confirm or NO to cancel.';
        
        addMessage('bot', summary);
      }
    } catch {
      addMessage('bot', 'Something went wrong. Please try again!');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (confirmed) => {
    const isHi = customer?.language === 'Hindi';
    const isHinglish = customer?.language === 'Hinglish';

    if (!confirmed) {
      setPendingOrder(null);
      const cancelMsg = isHi ? 'ऑर्डर कैंसल कर दिया गया है। आप फिर से ऑर्डर कर सकते हैं! 😊' 
                      : isHinglish ? 'Order cancel ho gaya hai. Aap phir se order kar sakte hain! 😊'
                      : 'Order cancelled. Feel free to order again! 😊';
      addMessage('bot', cancelMsg);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customer.name,
          customerPhone: customer.phone,
          items: pendingOrder.items,
          totalAmount: pendingOrder.total,
        }),
      });
      const data = await res.json();
      setPendingOrder(null);
      if (data.success) {
        const confirmMsg = isHi 
          ? `✅ ऑर्डर कन्फर्म हो गया!\n\nऑर्डर #${data.orderNumber}\n\nधन्यवाद ${customer.name}! हम आपका ऑर्डर तैयार कर रहे हैं। 🙏`
          : isHinglish
          ? `✅ Order confirm ho gaya!\n\nOrder #${data.orderNumber}\n\nThank you ${customer.name}! Hum aapka order taiyaar kar rahe hain. 🙏`
          : `✅ Order confirmed!\n\nOrder #${data.orderNumber}\n\nThank you ${customer.name}! We'll prepare your order. 🙏`;
        addMessage('bot', confirmMsg);
      } else {
        const errMsg = isHi ? 'ऑर्डर प्लेस करने में समस्या आई। कृपया फिर से प्रयास करें!' 
                   : isHinglish ? 'Order place karne mein problem aayi. Please try again!'
                   : 'Failed to place order. Please try again!';
        addMessage('bot', errMsg);
      }
    } catch {
      const errMsg = isHi ? 'कुछ गलत हो गया। कृपया फिर से प्रयास करें!' 
                 : isHinglish ? 'Kuch galat ho gaya. Please try again!'
                 : 'Something went wrong. Please try again!';
      addMessage('bot', errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      // Handle yes/no confirmation
      if (pendingOrder) {
        const text = input.trim().toLowerCase();
        if (text === 'yes' || text === 'y' || text === 'haan' || text === 'ha') {
          setInput('');
          addMessage('user', input.trim());
          handleConfirm(true);
        } else if (text === 'no' || text === 'n' || text === 'nahi') {
          setInput('');
          addMessage('user', input.trim());
          handleConfirm(false);
        } else {
          sendMessage();
        }
      } else {
        sendMessage();
      }
    }
  };

  return (
    <div style={styles.container}>
      {/* Messages */}
      <div style={styles.messages}>
        {messages.map(msg => (
          <div key={msg.id} style={{ ...styles.row, justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            {msg.role === 'bot' && <div style={styles.avatar}>🤖</div>}
            <div style={{ ...styles.bubble, ...(msg.role === 'user' ? styles.userBubble : styles.botBubble) }}>
              <span style={{ whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.5 }}>{msg.text}</span>
            </div>
          </div>
        ))}

        {/* Confirm buttons */}
        {pendingOrder && (
          <div style={styles.confirmRow}>
            <button style={styles.confirmYes} onClick={() => handleConfirm(true)}>✅ Confirm Order</button>
            <button style={styles.confirmNo} onClick={() => handleConfirm(false)}>❌ Cancel</button>
          </div>
        )}

        {loading && (
          <div style={styles.row}>
            <div style={styles.avatar}>🤖</div>
            <div style={styles.botBubble}>
              <span style={{ color: '#9CA3AF', fontSize: 14 }}>Typing...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={styles.inputBar}>
        <textarea
          style={styles.input}
          placeholder={step === 'name' ? 'Enter your name...' : step === 'phone' ? 'Enter phone number...' : 'Type your order...'}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
        />
        <button
          style={{ ...styles.sendBtn, opacity: (!input.trim() || loading) ? 0.5 : 1 }}
          onClick={sendMessage}
          disabled={!input.trim() || loading}
        >
          Send
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  messages: { flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 },
  row: { display: 'flex', alignItems: 'flex-end', gap: 8 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 },
  bubble: { maxWidth: '75%', padding: '10px 14px', borderRadius: 16, wordBreak: 'break-word' },
  userBubble: { backgroundColor: '#2563EB', color: '#fff', borderBottomRightRadius: 4 },
  botBubble: { backgroundColor: '#F3F4F6', color: '#111827', borderBottomLeftRadius: 4, border: '1px solid #E5E7EB' },
  confirmRow: { display: 'flex', gap: 8, justifyContent: 'center', padding: '8px 0' },
  confirmYes: { backgroundColor: '#22C55E', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontSize: 14, fontWeight: '700', cursor: 'pointer' },
  confirmNo: { backgroundColor: '#EF4444', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontSize: 14, fontWeight: '700', cursor: 'pointer' },
  inputBar: { display: 'flex', gap: 8, padding: '12px 16px', borderTop: '1px solid #E5E7EB', backgroundColor: '#fff' },
  input: { flex: 1, padding: '10px 14px', borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 14, outline: 'none', resize: 'none', fontFamily: 'inherit' },
  sendBtn: { backgroundColor: '#2563EB', color: '#fff', border: 'none', borderRadius: 12, padding: '10px 18px', fontSize: 14, fontWeight: '700', cursor: 'pointer' },
};