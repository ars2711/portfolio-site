# Firebase Deployment Checklist

## Pre-Deployment Checklist ✅

### 1. Configuration

- [ ] Update `.firebaserc` with your actual Firebase project ID
- [ ] Verify `firebase.json` settings
- [ ] Check all environment variables are set

### 2. Code Quality

- [ ] Test Flask app locally: `python app.py`
- [ ] Check for any console errors
- [ ] Verify all routes work correctly
- [ ] Test responsive design on mobile/tablet/desktop

### 3. Assets & Content

- [ ] All images optimized and loading
- [ ] Resume PDF uploaded to `/static/resume/`
- [ ] Update email address in resume and contact info
- [ ] Verify all project links in `data/projects.json`
- [ ] Check all social media links are correct

### 4. Performance

- [ ] Service worker registered correctly
- [ ] PWA manifest valid
- [ ] Meta tags complete and accurate
- [ ] All Bootstrap Icons loading
- [ ] GSAP and Three.js scripts loading

---

## Deployment Methods

### Option A: Static Site (Recommended for Start)

```bash
# 1. Build static site
python build.py

# 2. Test locally
firebase serve

# 3. Deploy
firebase deploy --only hosting
```

**Pros:** Fast, cheap, simple
**Cons:** No backend (contact form needs external service)

### Option B: Cloud Functions (Full Stack)

```bash
# 1. Deploy everything
firebase deploy

# 2. Or deploy separately
firebase deploy --only functions
firebase deploy --only hosting
```

**Pros:** Full backend, dynamic content
**Cons:** Cold starts, higher cost

---

## Post-Deployment Checklist ✅

### 1. Immediate Checks

- [ ] Visit deployed URL and verify homepage loads
- [ ] Test all navigation links
- [ ] Check mobile responsiveness
- [ ] Verify 3D hero animation works
- [ ] Test scroll animations on all pages
- [ ] Check custom cursor functionality

### 2. Page-by-Page Testing

- [ ] **Homepage:** Hero, projects grid, stats, CTA
- [ ] **Projects:** Filter pills, status badges, dual CTAs
- [ ] **About:** Story panels, timeline, animations
- [ ] **Skills:** Progress bars, toggle view
- [ ] **Contact:** Form (if using functions), social links
- [ ] **Resume:** Download PDF link, all sections
- [ ] **Stats:** All charts and data displaying

### 3. Performance & SEO

- [ ] Run Lighthouse audit (aim for 90+ scores)
- [ ] Check meta tags with Facebook Debugger
- [ ] Verify Twitter Card preview
- [ ] Test service worker (go offline and reload)
- [ ] Check PWA install prompt works
- [ ] Verify sitemap.xml (if generated)

### 4. Cross-Browser Testing

- [ ] Chrome/Edge
- [ ] Firefox
- [ ] Safari (desktop & iOS)
- [ ] Mobile browsers

### 5. External Services

- [ ] Set up contact form service (Formspree/EmailJS)
- [ ] Configure Firebase Analytics
- [ ] Add Google Search Console
- [ ] Submit to search engines

---

## Troubleshooting Common Issues

### Issue: 404 on page refresh

**Solution:** Ensure rewrites are configured in `firebase.json`

### Issue: Static assets not loading

**Solution:** Check file paths use `/static/` prefix

### Issue: Service worker not updating

**Solution:** Clear cache, hard reload (Ctrl+Shift+R)

### Issue: Cloud Function timeout

**Solution:** Cold starts are normal; optimize Flask app if persistent

### Issue: Contact form not working (static)

**Solution:** Integrate external form service (see DEPLOYMENT.md)

---

## Quick Commands Reference

```bash
# Login to Firebase
firebase login

# Initialize project (one-time)
firebase init

# Build static site
python build.py

# Test locally
firebase serve

# Deploy everything
firebase deploy

# Deploy hosting only
firebase deploy --only hosting

# Deploy functions only
firebase deploy --only functions

# View logs
firebase functions:log

# Open hosting URL
firebase open hosting:site
```

---

## Environment Variables (if using Cloud Functions)

Create `.env` file (NOT in git):

```
FLASK_ENV=production
SECRET_KEY=your-secret-key-here
CONTACT_EMAIL=your-email@example.com
```

---

## Performance Optimization Tips

1. **Enable Compression:** Already configured in headers
2. **Image Optimization:** Use WebP format where possible
3. **Code Splitting:** Consider lazy loading heavy components
4. **CDN:** Firebase Hosting includes global CDN
5. **Caching:** Already configured for 1 year on assets

---

## Monitoring & Maintenance

### Weekly

- [ ] Check Firebase usage/costs
- [ ] Review error logs
- [ ] Monitor performance metrics

### Monthly

- [ ] Update dependencies
- [ ] Review and update content
- [ ] Check for broken links

### Quarterly

- [ ] Run full security audit
- [ ] Lighthouse performance review
- [ ] Update portfolio projects

---

## Success Metrics

After deployment, track:

- **Performance:** Lighthouse scores > 90
- **Availability:** Uptime > 99.9%
- **Speed:** First Contentful Paint < 1.5s
- **Engagement:** Average session duration
- **Conversions:** Contact form submissions

---

## Support Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Flask Documentation](https://flask.palletsprojects.com/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [GSAP](https://greensock.com/docs/)
- [Three.js](https://threejs.org/docs/)

---

**🎉 Your portfolio is production-ready!**

Follow this checklist step-by-step for a smooth deployment.
