# Entangle Interactive Frontend - Guided Consultation UI Architecture

## Current Architecture Status

### **✅ Successfully Implemented**
The guided consultation UI has been successfully implemented with a **tab-optimized layout** that properly displays step content within the designated tab area. The overlay/popup issue has been resolved.

### **🎯 Current UI Structure**

#### **Layout Architecture**
The system uses a **dual-component strategy** to support both full-screen and tab-constrained environments:

1. **GuidedConsultationTabView.tsx** - Primary component optimized for tab constraints
2. **GuidedConsultation.tsx** - Full-screen component (maintained for backward compatibility)

#### **Tab-Optimized Layout (GuidedConsultationTabView.tsx)**

**Header Section** (flex-shrink-0):
- Horizontal step indicators (1, 2, 3, 4, 5) with proper state management
- Current step information display ("정보개요" with description)
- Navigation controls (이전/다음 buttons) with proper state validation

**Content Area** (flex-1 overflow-y-auto):
- Scrollable questions list optimized for tab height constraints
- Question cards with hover states and completion tracking
- Visual feedback for asked/completed questions
- Avatar speaking state management

**Footer Section** (flex-shrink-0):
- Progress bar with completion percentage
- Visual progress indicator

#### **Component Integration**
```
InteractiveAvatar.tsx
├── Tab System ("guided" | "questions" | "chat")
├── GuidedConsultationTabView (selectedTab === "guided")
├── Question handling (handleGuidedQuestionClick)
└── Avatar state management (isAvatarSpeaking)
```

### **🔧 Technical Implementation**

#### **File Structure**
```
components/GuidedConsultation/
├── GuidedConsultationTabView.tsx     # Tab-optimized main component (PRIMARY)
├── GuidedConsultation.tsx            # Full-screen component (LEGACY)
├── types.ts                          # Shared interfaces and types
├── stepData.ts                       # Step content and questions data
├── StepNavigation.tsx                # Full-screen navigation component
└── StepContent.tsx                   # Full-screen content component
```

#### **Key Props and Interfaces**
```typescript
interface GuidedConsultationProps {
  onQuestionClick: (question: string) => void;
  isAvatarSpeaking: boolean;
}

interface StepData {
  id: number;
  title: string;
  icon: string;
  description: string;
  questions: QuestionItem[];
  isCompleted: boolean;
  isActive: boolean;
  isAccessible: boolean;
}
```

#### **State Management**
- **Step Navigation**: Controlled progression with accessibility validation
- **Question Tracking**: Individual question completion state
- **Progress Calculation**: 50% completion threshold for step advancement
- **Avatar Integration**: Speech state prevents question interactions

### **🎨 Design System**

#### **Visual Design**
- **Gradient Themes**: Blue-to-cyan gradient system throughout
- **Typography**: Korean text optimized with proper font weights
- **Interactive States**: Hover, active, disabled, and completed states
- **Responsive Design**: Mobile-first approach with tab constraints

#### **Component States**
```css
Step Indicators:
- Completed: Green gradient with checkmark
- Active: Blue gradient with ring
- Accessible: Gray with hover
- Locked: Light gray, disabled cursor

Question Cards:
- Default: Slate background, blue accent
- Hover: Blue background transition
- Asked: Green background with checkmark
- Disabled: Gray with reduced opacity
```

### **🔄 Business Logic**

#### **Step Progression**
1. Step 1 starts active and accessible
2. Questions must be clicked to mark as asked
3. 50% completion threshold unlocks next step
4. Previous steps always remain accessible
5. Forward navigation requires step completion

#### **Question Interaction**
1. Avatar speaking state blocks all interactions
2. Clicked questions marked as asked (permanent)
3. Question click triggers avatar response
4. Completion tracking updates progress bar

### **📱 Integration Points**

#### **Avatar Integration Status**
- **✅ UI Integration**: Properly integrated with InteractiveAvatar.tsx
- **✅ State Management**: isAvatarSpeaking state properly handled
- **✅ Question Routing**: handleGuidedQuestionClick function implemented
- **❌ Avatar Response**: HeyGen SDK integration incomplete (UI test mode active)

#### **Current Avatar Flow**
```
InteractiveAvatar.tsx (line 306-312):
selectedTab === "guided" → GuidedConsultationTabView
  ↓
handleGuidedQuestionClick (line 125-149):
  ↓
isAvatarSpeaking check → sendMessage(question) → setSelectedTab("chat")
```

## **✅ AVATAR RESPONSE SYSTEM IMPLEMENTATION COMPLETE**

### **Current Status (Updated: 2025-09-14)**
- **UI System**: ✅ Complete and working
- **Avatar Integration**: ✅ UI test mode with comprehensive medical content
- **Response Content**: ✅ Updated to use stepData.ts medical content
- **Left Panel Display**: ✅ Avatar appears in left panel with 60/40 layout

### **Recently Completed Features**
1. **Medical Content Integration**:
   - ✅ Replaced simplified PREDEFINED_ANSWERS with comprehensive stepData.ts content
   - ✅ Created dynamic answer mapping system (`createAnswerMapping()`)
   - ✅ All medical questions now display detailed professional content
   - ✅ Single source of truth for medical information

2. **Avatar Response Panel**:
   - ✅ AvatarResponsePanelSimple.tsx component working
   - ✅ 60% avatar area / 40% question+answer layout implemented
   - ✅ Complete answer display (not streaming) as requested
   - ✅ Desktop-focused UI design

3. **Question-Answer Flow**:
   - ✅ Question click → Left panel avatar display → Medical content from stepData.ts
   - ✅ Response completion triggers "다음" button activation potential
   - ✅ State management for currentQuestion, currentAnswer, isResponseComplete

### **Technical Implementation Details**
- **File**: `InteractiveAvatar.tsx` lines 54-68
- **Method**: Dynamic mapping from stepData questions to content
- **Content Source**: All 15+ medical questions with comprehensive Korean medical text
- **Examples**: 백내장 정의, 수술 과정, 인공수정체 종류, 합병증, 회복 과정 등

### **Next Implementation Priority: REAL HEYGEN SDK INTEGRATION**
1. **Remove UI Test Mode**: Replace mock token with actual HeyGen authentication (line 118, InteractiveAvatar.tsx)
2. **Complete SDK Integration**: Implement actual avatar responses to guided questions
3. **Speech State Management**: Connect real avatar speaking state to UI
4. **Voice Integration**: Enable actual TTS for medical content responses

### **Implementation Notes**
- Current system works with `uiTestMode = false` ready for activation
- Mock token fallback active (line 134-138, InteractiveAvatar.tsx)
- All UI interactions ready for real avatar integration
- Medical content mapping system ready for HeyGen TTS integration

## **🔒 Architectural Preservation Rules**

### **DO NOT MODIFY**
- ✅ Current horizontal step navigation layout
- ✅ Tab-optimized content area structure
- ✅ Footer progress bar implementation
- ✅ Dual-component strategy (TabView vs full-screen)
- ✅ Question interaction patterns
- ✅ State management architecture

### **PRESERVE**
- **Layout Structure**: Header → Content → Footer pattern
- **Navigation Pattern**: Horizontal step indicators with state management
- **Question Cards**: Current design and interaction model
- **Progress Tracking**: Current completion calculation (50% threshold)
- **Responsive Design**: Current mobile-first approach

### **MAINTAIN COMPATIBILITY**
- Keep `GuidedConsultation.tsx` for full-screen scenarios
- Preserve shared types and data structures
- Maintain backward compatibility with existing integrations

## **🎯 Updated Action Items**

### **✅ COMPLETED (2025-09-14)**
1. **Medical Content Integration** - COMPLETED
   - ✅ stepData.ts content now used for all avatar responses
   - ✅ Dynamic answer mapping system implemented
   - ✅ All 15+ medical questions with comprehensive Korean content

2. **UI Implementation** - COMPLETED
   - ✅ Left panel avatar display with 60/40 layout
   - ✅ AvatarResponsePanelSimple component functional
   - ✅ Complete answer display (no streaming) as requested

### **🚧 NEXT PRIORITIES**

1. **Avatar SDK Implementation** (PRIORITY 1)
   - Replace UI test mode with actual HeyGen integration
   - Implement real authentication token handling
   - Connect TTS to comprehensive medical content

2. **Testing Validation** (PRIORITY 2)
   - Test avatar response accuracy with new medical content
   - Validate speech state management with real SDK
   - Ensure proper tab switching behavior

3. **Performance Optimization** (PRIORITY 3)
   - Test rendering performance with comprehensive content
   - Optimize question search/filtering if needed
   - Consider lazy loading for step content

## **🏗️ System Dependencies**

### **Core Dependencies**
- `@heygen/streaming-avatar`: Avatar SDK integration
- React state management for step progression
- Tailwind CSS for styling system
- TypeScript for type safety

### **Integration Requirements**
- InteractiveAvatar.tsx: Main container component
- Avatar session management: useStreamingAvatarSession hook
- Message handling: useTextChat hook for avatar communication

---

**Last Updated**: 2025-01-14
**UI Status**: ✅ Complete and Working
**Avatar Status**: ❌ Needs Implementation
**Priority**: Avatar SDK Integration