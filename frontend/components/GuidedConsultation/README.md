# Guided Consultation Interface

A comprehensive 5-step guided consultation interface for the AI ophthalmology consultation platform, designed to replace the simple question list with a structured medical information delivery system.

## Architecture Overview

### Component Structure
```
GuidedConsultation/
├── types.ts                 # TypeScript interfaces and enums
├── stepData.ts             # Medical content data for all 5 steps
├── StepNavigation.tsx      # Left sidebar with step progression
├── StepContent.tsx         # Right panel with step content and questions
├── GuidedConsultation.tsx  # Main orchestrating component
├── MobileOptimizedLayout.tsx # Mobile-responsive wrapper
└── index.ts               # Export barrel file
```

## Features Implemented

### ✅ 5-Step Structured Process
1. **정보개요 (Information Overview)** - Basic cataract information and symptoms
2. **백내장의 정의, 수술 과정 (Definition and Surgical Process)** - Detailed surgical procedure
3. **인공수정체 결정 (IOL Selection)** - Lens selection guidance
4. **백내장 수술 후 시력, 일상생활 (Post-surgery Vision and Daily Life)** - Recovery information
5. **백내장 수술의 합병증과 부작용 (Complications and Side Effects)** - Risk management

### ✅ Medical-Professional UI Design
- **Blue/Cyan theme** matching existing brand identity
- **Progress indicators** with checkmarks for completed steps
- **Clean medical styling** with proper information hierarchy
- **Accessibility features** with large fonts and proper contrast

### ✅ Interactive Step Navigation
- **Vertical step progression** on the left side
- **Click-to-navigate** between accessible steps
- **Visual status indicators** (pending, active, completed)
- **Progress bar** showing overall completion

### ✅ Rich Content Areas
- **Structured medical information** with sections and highlights
- **Key point callouts** with visual emphasis
- **Step-specific questions** ready for avatar interaction
- **Professional medical language** in Korean

### ✅ Avatar Integration
- **Seamless question forwarding** to existing avatar system
- **Speech state awareness** - disables interactions during avatar speech
- **Chat history integration** - automatically switches to chat tab after questions
- **Session state management** with existing avatar controls

### ✅ Responsive Design
- **Mobile-first approach** with optimized layouts
- **Tablet-friendly** navigation patterns
- **Desktop full-screen** experience
- **Dynamic content sizing** based on screen size

## Integration Strategy

### With InteractiveAvatar Component
```tsx
// Added new "guided" tab to existing tab system
const [selectedTab, setSelectedTab] = useState<"chat" | "questions" | "guided">("guided");

// New handler for guided consultation questions
const handleGuidedQuestionClick = (question: string) => {
  if (sessionState === StreamingAvatarSessionState.CONNECTED) {
    sendMessage(question);
    setSelectedTab("chat"); // Auto-switch to chat after question
  }
};

// Integrated into existing tab structure
{selectedTab === "guided" ? (
  <GuidedConsultation
    onQuestionClick={handleGuidedQuestionClick}
    isAvatarSpeaking={isAvatarSpeaking}
  />
) : (
  // Existing question/chat tabs
)}
```

## State Management

### Step Progression Logic
```typescript
interface GuidedConsultationState {
  currentStep: number;           // Currently active step
  completedSteps: number[];      // Array of completed step IDs
  stepStatuses: Record<number, StepStatus>; // Status for each step
  isStepTransitioning: boolean;  // Animation state
}

enum StepStatus {
  PENDING = 'pending',    // Not yet accessible
  ACTIVE = 'active',      // Currently viewing
  COMPLETED = 'completed' // Finished step
}
```

### Navigation Rules
- **Forward progression**: Users can advance to next steps
- **Backward navigation**: Users can revisit previous steps
- **Completion tracking**: Steps marked complete when questions asked or manually marked
- **Access control**: Future steps locked until current step accessed

## Medical Content Structure

### Content Organization
Each step contains:
- **Sections**: Logically grouped information blocks
- **Content arrays**: Bullet points with medical facts
- **Highlights**: Key medical terms and concepts
- **Questions**: Step-specific queries for the avatar

### Example Content Structure
```typescript
{
  id: 1,
  title: "정보개요",
  description: "백내장 기본 정보와 증상 이해하기",
  content: {
    sections: [
      {
        title: "백내장이란?",
        content: ["Medical fact 1", "Medical fact 2"],
        highlights: ["Key term 1", "Key term 2"]
      }
    ]
  },
  questions: ["관련 질문 1", "관련 질문 2"]
}
```

## Accessibility Features

### WCAG 2.1 AA Compliance
- **Keyboard navigation** support for all interactive elements
- **High contrast** color scheme with medical blue/cyan theme
- **Large font sizes** suitable for visually impaired users
- **Screen reader** compatible with proper ARIA labels
- **Focus management** with clear visual indicators

### Mobile Accessibility
- **Touch-friendly** button sizes (minimum 44px touch targets)
- **Swipe navigation** support for step transitions
- **Responsive text scaling** based on device settings
- **Voice activation** ready for mobile accessibility features

## Performance Optimizations

### Loading Strategy
- **Lazy content loading** for step content
- **Memoized components** to prevent unnecessary re-renders
- **Optimized state updates** with callback functions
- **Minimal re-renders** during step transitions

### Bundle Optimization
- **Tree-shaking friendly** export structure
- **Minimal external dependencies** (only @heroicons/react)
- **Efficient component splitting** for code splitting

## Usage Examples

### Basic Implementation
```tsx
import { GuidedConsultation } from '@/components/GuidedConsultation';

function ConsultationPage() {
  const handleQuestionClick = (question: string) => {
    // Send to avatar system
    sendMessage(question);
  };

  return (
    <GuidedConsultation
      onQuestionClick={handleQuestionClick}
      isAvatarSpeaking={isAvatarSpeaking}
    />
  );
}
```

### With Mobile Optimization
```tsx
import { MobileOptimizedLayout } from '@/components/GuidedConsultation';

function MobileConsultationPage() {
  return (
    <MobileOptimizedLayout
      onQuestionClick={handleQuestionClick}
      isAvatarSpeaking={isAvatarSpeaking}
    />
  );
}
```

## Future Enhancements

### Phase 2 Features
- **Progress persistence** across user sessions
- **Personalized content** based on user profile
- **Step completion analytics** for improvement insights
- **Dynamic content updates** from CMS integration

### Advanced Features
- **Voice navigation** for hands-free operation
- **Step bookmarking** for quick reference
- **Print-friendly** step summaries
- **Multi-language support** expansion

## Testing Considerations

### Unit Tests Needed
- Step navigation logic
- Content rendering accuracy
- Question forwarding functionality
- State management correctness

### Integration Tests Needed
- Avatar system integration
- Tab switching behavior
- Mobile responsive breakpoints
- Accessibility compliance validation

### User Testing Focus
- Medical professional review of content accuracy
- Patient comprehension of information hierarchy
- Navigation intuitiveness across devices
- Avatar interaction workflow smoothness