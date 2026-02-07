# Timelines Application - Development Guide

## Project Overview

Build a social media platform for creating, sharing, and discovering chronological timelines of events. Users can create timelines (e.g., "Kendrick and Drake beef"), add various event types, and share publicly or keep private.

**Tech Stack:**
- Backend: Python Django REST Framework (SQLite3 for development)
- Frontend: React Native (Expo)
- Existing Structure: `t_server/` and `t-client/`

---

## Phase 1: Backend Development (t_server)

### Step 1.1: Install Django REST Framework Dependencies
```bash
cd t_server
# Activate your virtual environment if you have one
pip install djangorestframework django-cors-headers pillow python-decouple
pip freeze > requirements.txt
```

**Deliverable:** Dependencies installed, requirements.txt updated

---

### Step 1.2: Configure Django Settings
Update `settings.py`:
- Add `'rest_framework'`, `'corsheaders'` to `INSTALLED_APPS`
- Add `'corsheaders.middleware.CorsMiddleware'` to `MIDDLEWARE` (at the top)
- Configure CORS for development:
  ```python
  CORS_ALLOWED_ORIGINS = [
      "http://localhost:8081",
      "http://localhost:19000",
      "http://localhost:19001",
  ]
  CORS_ALLOW_CREDENTIALS = True
  ```
- Configure media files:
  ```python
  MEDIA_URL = '/media/'
  MEDIA_ROOT = BASE_DIR / 'media'
  ```
- Add REST framework settings:
  ```python
  REST_FRAMEWORK = {
      'DEFAULT_AUTHENTICATION_CLASSES': [
          'rest_framework.authentication.TokenAuthentication',
      ],
      'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
      'PAGE_SIZE': 20
  }
  ```
- Add `'rest_framework.authtoken'` to `INSTALLED_APPS`

**Deliverable:** Run migrations, server starts successfully

---

### Step 1.3: Create Users App & Authentication
```bash
cd t_server
python manage.py startapp users
```

Add `'users'` to `INSTALLED_APPS` in settings.py

Create authentication functionality:
- Extend User model with profile fields (or create UserProfile model)
- Create serializers: `UserSerializer`, `RegisterSerializer`, `LoginSerializer`
- Create views for registration, login, logout, user profile
- Configure Token authentication

**Create `users/urls.py`:**
```python
urlpatterns = [
    path('register/', RegisterView.as_view()),
    path('login/', LoginView.as_view()),
    path('logout/', LogoutView.as_view()),
    path('profile/', UserProfileView.as_view()),
    path('profile/<int:pk>/', UserDetailView.as_view()),
]
```

**Include in main urls.py:**
```python
urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('users.urls')),
]
```

**Deliverable:** Test endpoints with curl/Postman:
- `POST /api/auth/register/` 
- `POST /api/auth/login/` (returns token)
- `GET /api/auth/profile/` (with auth header)

---

### Step 1.4: Create Timelines App & Models
```bash
cd t_server
python manage.py startapp timelines
```

Add `'timelines'` to `INSTALLED_APPS`

**Create models in `timelines/models.py`:**

**Timeline model:**
- `title` (CharField, max_length=200)
- `description` (TextField, blank=True)
- `creator` (ForeignKey to User)
- `is_private` (BooleanField, default=False)
- `slug` (SlugField, unique=True)
- `likes_count` (IntegerField, default=0)
- `created_at` (DateTimeField, auto_now_add=True)
- `updated_at` (DateTimeField, auto_now=True)

**Event model:**
- `timeline` (ForeignKey to Timeline, related_name='events')
- `event_type` (CharField, choices=['text', 'link', 'image', 'video'])
- `event_date` (DateTimeField) - when event occurred
- `title` (CharField, max_length=300)
- `description` (TextField, blank=True)
- `url` (URLField, blank=True, null=True) - for link type
- `media_file` (FileField/ImageField, blank=True, null=True)
- `caption` (TextField, blank=True)
- `order` (IntegerField, default=0)
- `created_at` (DateTimeField, auto_now_add=True)
- `updated_at` (DateTimeField, auto_now=True)

**Like model:**
- `user` (ForeignKey to User)
- `timeline` (ForeignKey to Timeline)
- `created_at` (DateTimeField, auto_now_add=True)
- Add `unique_together = ['user', 'timeline']`

**Add to `timelines/admin.py`** to manage via Django admin

**Deliverable:** 
```bash
python manage.py makemigrations
python manage.py migrate
```
Verify models in Django admin

---

### Step 1.5: Create Timeline Serializers & ViewSets
Create `timelines/serializers.py`:
- `EventSerializer` - all event fields
- `TimelineListSerializer` - basic timeline info without events
- `TimelineDetailSerializer` - includes nested events, creator info
- `TimelineCreateSerializer` - for creating timelines

Create `timelines/views.py`:
- `TimelineViewSet` with all CRUD operations
- Override `get_queryset()` to filter private timelines
- Add custom action `@action` for user's own timelines
- Implement permissions (IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly)

**Create `timelines/urls.py`:**
```python
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
router.register(r'timelines', TimelineViewSet, basename='timeline')

urlpatterns = router.urls
```

**Include in main urls.py:**
```python
urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('users.urls')),
    path('api/', include('timelines.urls')),
]
```

**Deliverable:** Test endpoints:
- `GET /api/timelines/` - list timelines
- `POST /api/timelines/` - create timeline (authenticated)
- `GET /api/timelines/{id}/` - timeline details
- `PUT /api/timelines/{id}/` - update (owner only)
- `DELETE /api/timelines/{id}/` - delete (owner only)

---

### Step 1.6: Create Event Endpoints
Add EventViewSet to `timelines/views.py`:
- CRUD operations for events
- Filter by timeline
- Validate user owns parent timeline
- Handle file uploads
- Auto-order by event_date

Register in router:
```python
router.register(r'events', EventViewSet, basename='event')
```

**Deliverable:** Test endpoints:
- `POST /api/events/` - create event (include timeline ID, verify ownership)
- `GET /api/timelines/{id}/` - verify events appear in chronological order
- `PUT /api/events/{id}/` - update event
- `DELETE /api/events/{id}/` - delete event
- Test with all event types (text, link, image, video)

---

### Step 1.7: Implement Like Functionality
Add methods to TimelineViewSet:
- `@action(methods=['post'], detail=True)` for `like/` endpoint
- Toggle like (create if doesn't exist, delete if exists)
- Update timeline's `likes_count`
- Return updated like status

Add `LikeSerializer` if needed

**Deliverable:** Test:
- `POST /api/timelines/{id}/like/` - toggle like
- Verify `likes_count` updates
- Verify same user can unlike

---

### Step 1.8: Add Search, Filter & Ordering
Update TimelineViewSet:
- Add `filter_backends = [SearchFilter, OrderingFilter]`
- Add `search_fields = ['title', 'description', 'creator__username']`
- Add `ordering_fields = ['created_at', 'likes_count', 'updated_at']`
- Add `ordering = ['-created_at']` (default)

Install if needed:
```bash
pip install django-filter
```

**Deliverable:** Test:
- `GET /api/timelines/?search=kendrick`
- `GET /api/timelines/?ordering=-likes_count`
- `GET /api/timelines/?ordering=-created_at`

---

### Step 1.9: Add User Timeline Endpoints
Add custom actions to TimelineViewSet:
- `@action(detail=False)` for `my_timelines/` - current user's timelines
- Add view for viewing another user's public timelines

**Deliverable:** Test:
- `GET /api/timelines/my_timelines/` - shows user's private + public
- `GET /api/users/{id}/timelines/` - shows user's public only

---

### Step 1.10: Backend Testing & Documentation
- Test all endpoints with different user scenarios
- Verify permissions (can't edit others' timelines)
- Test file uploads work correctly
- Verify private timelines don't leak
- Create API documentation (use drf-spectacular or manual)
- Update README with API endpoints

**Deliverable:** All backend functionality working and documented

---

## Phase 2: Frontend Development (t-client)

### Step 2.1: Install Dependencies
```bash
cd t-client
npx expo install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs
npx expo install react-native-screens react-native-safe-area-context
npm install axios @react-native-async-storage/async-storage
npx expo install expo-image-picker expo-av
npm install react-native-url-polyfill
```

**Deliverable:** Dependencies installed, app runs with `npx expo start`

---

### Step 2.2: Create API Service
Create `src/services/api.js`:
```javascript
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://YOUR_LOCAL_IP:8000/api'; // Update with your IP

const api = axios.create({
  baseURL: API_URL,
});

// Add token to requests
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

export default api;
```

Create API methods for all endpoints

**Deliverable:** Test API connection with a simple GET request

---

### Step 2.3: Setup Navigation Structure
Create folder structure:
```
src/
  screens/
    auth/
      LoginScreen.js
      RegisterScreen.js
    timelines/
      FeedScreen.js
      TimelineDetailScreen.js
      CreateTimelineScreen.js
      AddEventScreen.js
    profile/
      ProfileScreen.js
  navigation/
    AppNavigator.js
  components/
  services/
```

Setup navigation with:
- Auth Stack (Login, Register)
- Main Tabs (Feed, Create, Profile)
- Check for token in AsyncStorage to determine initial route

**Deliverable:** Navigation works, can switch between screens

---

### Step 2.4: Build Authentication Screens
Create `LoginScreen.js` and `RegisterScreen.js`:
- Form inputs (username, email, password)
- Call `/api/auth/login/` or `/api/auth/register/`
- Store token in AsyncStorage on success
- Navigate to main app

**Deliverable:** User can register, login, token persists on app reload

---

### Step 2.5: Build Feed Screen
Create `FeedScreen.js`:
- Fetch timelines from `/api/timelines/`
- Display in FlatList
- Timeline card component showing: title, description, creator, likes
- Pull-to-refresh
- Tap to navigate to detail screen

**Deliverable:** Feed displays timelines from backend

---

### Step 2.6: Build Timeline Detail Screen
Create `TimelineDetailScreen.js`:
- Fetch timeline with events
- Display timeline header (title, description, creator, like button)
- Render events in chronological order
- Different rendering for each event type:
  - Text: show title + description
  - Link: show URL (make clickable)
  - Image: show image with caption
  - Video: show video player with caption
- Show Edit/Delete buttons if user is owner

**Deliverable:** Timeline detail shows all event types correctly

---

### Step 2.7: Build Create Timeline Screen
Create `CreateTimelineScreen.js`:
- Form: title, description, is_private toggle
- POST to `/api/timelines/`
- Navigate to timeline detail or add event screen

**Deliverable:** User can create timeline

---

### Step 2.8: Build Add Event Screen
Create `AddEventScreen.js`:
- Event type selector (text, link, image, video)
- Conditional form fields based on type
- Date/time picker for event_date
- Image picker for image type
- Video picker for video type
- POST to `/api/events/`

**Deliverable:** User can add all event types to timeline

---

### Step 2.9: Implement Like Functionality
Add like button to timeline cards and detail screen:
- POST to `/api/timelines/{id}/like/`
- Update UI optimistically
- Show current like status

**Deliverable:** Like/unlike works, count updates

---

### Step 2.10: Build Profile Screen
Create `ProfileScreen.js`:
- Display user info
- Show user's timelines (call `/api/timelines/my_timelines/`)
- Edit profile button
- Logout button (clear AsyncStorage, navigate to login)

**Deliverable:** Profile displays correctly, logout works

---

### Step 2.11: Add Search & Polish
- Add search bar to FeedScreen
- Implement search API call
- Add loading states (ActivityIndicator)
- Add error handling and user feedback
- Empty states for no data
- Improve styling and UX

**Deliverable:** Search works, app has polished UI

---

### Step 2.12: Test End-to-End Flows
Test complete user journeys:
- Register → Create timeline → Add events → View in feed
- Login → Like timeline → View profile
- Create private timeline → Verify not visible to others
- Edit timeline → Delete timeline

**Deliverable:** All features working smoothly

---

## Testing Checklist

- [ ] User can register and login
- [ ] Token persists across app restarts
- [ ] Public timelines visible in feed
- [ ] Private timelines only visible to owner
- [ ] Can create timeline with all event types
- [ ] Events display in chronological order
- [ ] Images and videos upload successfully
- [ ] Like/unlike updates count immediately
- [ ] Can edit own timelines
- [ ] Can delete own timelines
- [ ] Cannot edit others' timelines
- [ ] Search returns relevant results
- [ ] Logout clears session
- [ ] Error messages are clear
- [ ] App handles network errors gracefully

---

## Development Tips

1. **Django server IP**: When testing on physical device, use your computer's local IP instead of `localhost` in API_URL
2. **CORS**: If you get CORS errors, verify CORS settings in Django and check the origin
3. **File uploads**: Ensure `MEDIA_URL` is accessible from Expo app
4. **Expo**: Use `npx expo start --tunnel` if having network issues
5. **Debugging**: Use React Native Debugger or Expo dev tools
6. **Testing**: Use Django admin to verify data is saved correctly
7. **Hot reload**: Django has auto-reload, Expo has fast refresh

---

## Common Issues & Solutions

**"Network Error" in Expo**: Check API_URL uses your computer's IP, not localhost
**CORS Error**: Add Expo's origin to CORS_ALLOWED_ORIGINS in Django
**Images not displaying**: Verify MEDIA_URL is accessible, check file paths
**Token not persisting**: Ensure AsyncStorage.setItem is awaited
**Events out of order**: Check ordering in Django queryset (use `event_date`)
**Upload fails**: Check file size limits, verify content-type headers

---

## Quick Start Commands

**Backend (t_server):**
```bash
cd t_server
python manage.py runserver 0.0.0.0:8000
```

**Frontend (t-client):**
```bash
cd t-client
npx expo start
```