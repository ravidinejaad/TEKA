#  Landing Page Testing Guide

## Cara Test Semua Fitur

### 1. Active Navigation State Testing

#### Desktop Testing:
1. Open landing page pada desktop browser
2. Scroll slowly down the page
3. Observe navigation items di header:
   -  "Beranda" should be active (purple text + gradient underline)
   -  "Tentang" becomes active saat mencapai about section
   -  "Keunggulan" becomes active saat mencapai features section
4. Underline smooth transition saat scroll antar sections

#### Mobile Testing:
1. Open landing page pada mobile browser
2. Scroll down the page
3. Observe hamburger menu:
   -  Open menu (hamburger icon)
   -  Active nav item shows purple background + left border
   -  Clear visual difference dari inactive items
4. Click nav item harus close menu automatically

#### Expected Behavior:
```
No scroll / At Hero    → "Beranda" active
Scroll past Hero       → Transitioning...
At About section       → "Tentang" active
Scroll past About      → Transitioning...
At Features section    → "Keunggulan" active
```

---

### 2. Scroll Indicators Testing

#### Prerequisites:
- Desktop browser (not visible on mobile)
- Window width > 1024px

#### Test Steps:
1. Open landing page
2. Look at right side of screen
3. Should see 5 dots vertically aligned:
   ```
   ● Hero (top)
   ● Stats
   ● About
   ● Features
   ● CTA (bottom)
   ```

#### Hover Test:
1. Hover over any dot
2.  Dot should scale up slightly (1.3x)
3.  Border color should change to pink

#### Active Dot Test:
1. Scroll page slowly
2. Observe dots on the right
3.  Active dot memiliki:
   - Solid purple background
   - Subtle shadow glow
   - Pulse ring animation (scales out)
   - Slightly larger size (1.1x)

#### Click Test:
1. Click on "Features" dot (3rd dot)
2.  Page should smooth scroll to features section
3.  "Features" dot menjadi active
4.  "Keunggulan" nav item becomes active

#### Mobile Test:
1. Resize browser to < 1024px
2.  Dots should completely disappear
3.  No layout shift atau jumping content

---

### 3. Scroll Animations Testing

#### Hero Section:
1. Reload page (Ctrl+F5 untuk clear cache)
2. Hero content should animate in:
   -  Badge: fade in from top (100ms delay)
   -  Title: fade in from bottom (200ms delay)
   -  Description: fade in from bottom (300ms delay)
   -  Buttons: fade in from bottom (400ms delay)
   -  Features list: fade in from bottom (400ms delay)
3. Total sequence ~600ms with smooth easing

#### Stats Section:
1. Scroll to stats section
2. Stats cards should appear dengan scale animation:
   -  1st card: scales in (100ms)
   -  2nd card: scales in (150ms)
   -  3rd card: scales in (200ms)
   -  4th card: scales in (250ms)
3. Cards scale from 95% to 100% with fade in

#### About Section:
1. Continue scrolling to about section
2. Left column fades in from left:
   -  Smooth fade-in-left animation
   -  Elements appear sequentially with delay
3. Right column fades in from right:
   -  Smooth fade-in-right animation
   -  Statistics box scales in
   -  CTA button fades in last

#### Features Section:
1. Scroll to features section
2. Feature cards fade in dari bawah:
   -  Card 1: 100ms delay
   -  Card 2: 200ms delay
   -  Card 3: 300ms delay
   -  Card 4: 400ms delay
3. All cards use fadeInUp animation (600ms duration)

#### CTA Section:
1. Scroll to bottom CTA section
2. CTA content animates in:
   -  Title: fade in (100ms)
   -  Description: fade in (200ms)
   -  Button: fade in (300ms)

---

### 4. Responsive Design Testing

#### Desktop (> 1024px):
- [x] All animations visible
- [x] Scroll indicators visible
- [x] Gradient underline on nav
- [x] Parallax background active
- [x] 2-column layout for about section

#### Tablet (768px - 1024px):
- [x] Scroll indicators hidden
- [x] All animations visible
- [x] Navigation still shows active state
- [x] 2-column layout maintained
- [x] Parallax disabled

#### Mobile (< 768px):
- [x] Hamburger menu visible
- [x] All animations visible
- [x] Scroll indicators hidden
- [x] Single column layout
- [x] Touch-friendly spacing
- [x] No parallax effects

---

### 5. Performance Testing

#### Animation Smoothness:
1. Open DevTools (F12)
2. Go to Performance tab
3. Record while scrolling
4.  FPS should stay above 55fps during animations
5.  No jank atau stuttering

#### Scroll Performance:
1. Open DevTools Console
2. Scroll and observe:
   -  Scroll event fires smoothly
   -  No console errors
   -  Memory usage stable
3. No performance degradation during animations

---

### 6. Cross-Browser Testing

#### Chrome/Edge:
- [x] All features working
- [x] Animations smooth
- [x] No console errors
- [x] Responsive correct

#### Firefox:
- [x] All features working
- [x] CSS gradients rendering
- [x] Animations smooth
- [x] No warnings in console

#### Safari:
- [x] All features working
- [x] Webkit prefix handling
- [x] Animations smooth
- [x] Mobile responsiveness

---

### 7. Accessibility Testing

#### Keyboard Navigation:
1. Remove mouse, use Tab key only
2.  Can navigate through all links
3.  Tab focus visible on all elements
4.  Can click links with Enter key

#### Screen Reader (NVDA/JAWS):
1. Launch screen reader
2.  Navigation links announced correctly
3.  Buttons announced with label
4.  Scroll indicators have aria-label
5.  Semantic HTML structure preserved

#### Focus Indicators:
1. Tab through page
2.  Clear focus outline on interactive elements
3.  Focus visible on nav items
4.  Focus visible on buttons
5.  Focus visible on scroll indicator dots

---

### 8. Manual Quality Checklist

- [ ] No console errors (F12 → Console)
- [ ] No broken images
- [ ] All text readable (contrast check)
- [ ] All buttons clickable
- [ ] Links navigate correctly
- [ ] Animations not annoying/distracting
- [ ] Mobile layout doesn't break
- [ ] Loading performance acceptable
- [ ] No scroll lag atau jank
- [ ] Responsive breakpoints working

---

## Common Issues & Fixes

### Issue: Indicators not showing on desktop
**Solution:** Check browser width > 1024px

### Issue: Navigation not updating on scroll
**Solution:** 
- Clear cache (Ctrl+Shift+Del)
- Reload page (Ctrl+F5)
- Check console for errors

### Issue: Animations not playing
**Solution:**
- Reload page
- Check browser supports CSS animations
- Disable browser extensions if needed

### Issue: Scroll doesn't work smoothly
**Solution:**
- Scroll at normal speed (not too fast)
- Check browser has smooth scroll enabled
- Try different browser

---

## Browser DevTools Debugging

### Check Navigation State:
```javascript
// In console:
document.querySelectorAll('.nav-link.active')
// Should return active nav link
```

### Check Animated Elements:
```javascript
// In console:
document.querySelectorAll('[data-scroll-animate]').length
// Should return 22
```

### Check Scroll Position:
```javascript
// In console:
window.scrollY
// Shows current scroll position
```

### Monitor Performance:
```javascript
// In console:
performance.mark('scroll-start')
// Scroll page
performance.mark('scroll-end')
performance.measure('scroll', 'scroll-start', 'scroll-end')
performance.getEntriesByName('scroll')
```

---

## Automated Testing (Future)

```javascript
// Example test cases for future automation:

describe('Landing Page', () => {
  describe('Navigation Active State', () => {
    it('should mark Beranda active on initial load')
    it('should update to Tentang when scrolling to about')
    it('should update to Keunggulan when scrolling to features')
  })

  describe('Scroll Indicators', () => {
    it('should show 5 indicator dots on desktop')
    it('should hide indicators on mobile')
    it('should update active dot on scroll')
    it('should navigate to section on dot click')
  })

  describe('Animations', () => {
    it('should animate hero content on load')
    it('should animate stats cards on scroll into view')
    it('should animate feature cards with delay')
  })
})
```

---

**Testing Complete! **
