# Feature Specification: Deadline-Based Poll & Voting System

**Feature Branch**: `001-deadline-voting`  
**Created**: 2025-12-18  
**Status**: Draft  
**Input**: User description: "Xây dựng hệ thống tạo Poll, mời người khác vote, chốt kết quả theo deadline. Chủ poll tạo câu hỏi, lựa chọn, đặt deadline; người dùng nhận link/mã tham gia, vote một lần; kết quả hiển thị thời gian thực (ẩn/hiện theo cấu hình)."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Create Basic Poll with Deadline (Priority: P1)

A poll creator wants to quickly gather opinions from a group by creating a simple poll with a question, multiple choices, and a voting deadline.

**Why this priority**: This is the core MVP functionality - without the ability to create and share a poll, no other features matter. This single story delivers immediate value.

**Independent Test**: Can be fully tested by creating a poll, setting a deadline, and verifying the poll is accessible via a shareable link. Delivers a working voting system that multiple users can access.

**Acceptance Scenarios**:

1. **Given** I am logged in as a poll creator, **When** I create a new poll with a question "What's our next team lunch?" and options "Pizza, Sushi, Tacos", and set deadline to 2 hours from now, **Then** the system generates a unique shareable link and displays a countdown timer
2. **Given** I have created a poll, **When** I share the link with participants, **Then** they can access the poll without requiring an account
3. **Given** I set a poll deadline, **When** the deadline expires, **Then** voting is automatically closed and no more votes are accepted
4. **Given** a poll deadline has passed, **When** anyone tries to access the poll, **Then** they see "Voting closed" message with final results

---

### User Story 2 - Vote Once and See Results (Priority: P2)

A participant receives a poll link, casts their vote, and sees how others voted based on the poll's visibility settings.

**Why this priority**: Voting is the second essential piece of the MVP. Combined with P1, this creates a complete voting loop. Real-time results enhance engagement.

**Independent Test**: Can be tested by accessing a poll via link, submitting a vote, and verifying vote is recorded and results are displayed according to configuration. No need for poll creation features to test.

**Acceptance Scenarios**:

1. **Given** I receive a poll link, **When** I open it and select "Pizza", **Then** my vote is recorded and I see a success message
2. **Given** I have already voted on a poll, **When** I try to access it again using the same link, **Then** the system shows "You have already voted" and displays my previous choice
3. **Given** the poll is configured for "live results", **When** I submit my vote, **Then** I immediately see real-time vote counts and percentages for all options
4. **Given** the poll is configured for "hidden results", **When** I submit my vote, **Then** I see a "Vote recorded" confirmation but no vote counts until the deadline passes
5. **Given** a poll has 10 voters and I am the 11th, **When** I vote, **Then** the results update to show 11 total votes with correct percentages

---

### User Story 3 - Configure Result Visibility (Priority: P3)

A poll creator wants to control when participants can see voting results to prevent bandwagon effects or maintain suspense.

**Why this priority**: This enhances poll quality and flexibility but isn't required for basic functionality. Adds strategic value for specific use cases like surveys or contests.

**Independent Test**: Can be tested by creating polls with different visibility settings and verifying behavior at voting time and after deadline. Independent of other advanced features.

**Acceptance Scenarios**:

1. **Given** I am creating a poll, **When** I select "Hidden until deadline" option, **Then** voters only see results after the deadline expires
2. **Given** I am creating a poll, **When** I select "Show live results" option, **Then** voters see real-time vote counts immediately after voting
3. **Given** I am creating a poll, **When** I select "Creator only" option, **Then** I can see results anytime but voters never see results even after deadline
4. **Given** I have configured "Hidden until deadline", **When** the deadline passes, **Then** the results automatically become visible to all participants who voted

---

### User Story 4 - Manage and Track My Polls (Priority: P4)

A poll creator wants to view all polls they've created, check their status (active/closed), and see participation rates.

**Why this priority**: This is a quality-of-life feature for power users. Essential for creators managing multiple polls but not needed for single-poll use cases.

**Independent Test**: Can be tested by creating multiple polls and verifying they appear in a list with status, participant count, and deadline information. Independent feature that doesn't affect core voting.

**Acceptance Scenarios**:

1. **Given** I am logged in, **When** I navigate to "My Polls" dashboard, **Then** I see a list of all polls I've created with status (Active/Closed)
2. **Given** I have created 3 polls, **When** I view my dashboard, **Then** each poll shows: question title, number of votes, total participants, time remaining, and shareable link
3. **Given** a poll has reached its deadline, **When** I view my dashboard, **Then** the poll status shows "Closed" with final vote counts
4. **Given** I click on a poll in my dashboard, **When** the details page loads, **Then** I see full results breakdown, participant list (if configured), and vote timestamps

---

### User Story 5 - Extend or Close Poll Early (Priority: P5)

A poll creator realizes they need more time or have enough responses and wants to adjust the deadline accordingly.

**Why this priority**: This is a convenience feature for exceptional situations. Most polls won't need deadline adjustments, making this lower priority.

**Independent Test**: Can be tested by creating a poll, modifying its deadline, and verifying the new deadline is enforced. Requires poll management features but doesn't depend on voting mechanics.

**Acceptance Scenarios**:

1. **Given** I have an active poll with no votes yet, **When** I extend the deadline by 2 hours, **Then** the new deadline is saved and countdown timer updates for all viewers
2. **Given** I have an active poll with 5 votes, **When** I try to extend the deadline, **Then** the system prevents the change and shows "Cannot modify deadline after votes are received" (per Constitution Principle II)
3. **Given** I have an active poll, **When** I click "Close poll now", **Then** voting immediately stops and final results are displayed
4. **Given** I close a poll early, **When** participants try to access it, **Then** they see "Poll closed by creator" message with current results

---

### Edge Cases

- What happens when a user tries to vote at the exact moment the deadline expires? (System checks server time and rejects if expired)
- How does the system handle users trying to vote multiple times using different browsers/devices but same account? (Track by user ID if logged in, by IP + browser fingerprint for anonymous polls)
- What happens if a poll creator deletes their account while polls are still active? (Polls remain active; ownership transfers to system admin or polls are archived with results preserved)
- How does system handle polls with zero votes when deadline expires? (Poll closes normally, displays "No votes received" message)
- What happens when two users vote at exactly the same time? (Database handles concurrent writes with proper transaction isolation)
- What if a participant accesses a poll after deadline but before results are calculated? (System shows "Calculating results..." loading state)
- How does system display fractional percentages? (Round to 1 decimal place: 33.3%, 33.3%, 33.4%)

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: System MUST allow poll creators to create a poll with a question text (max 500 characters) and between 2 and 10 answer choices (each max 200 characters)
- **FR-002**: System MUST require poll creators to set a deadline when creating a poll, with minimum 1 minute and maximum 90 days from creation time
- **FR-003**: System MUST generate a unique, shareable URL for each poll that remains valid until poll is manually deleted
- **FR-004**: System MUST enforce one-vote-per-user constraint using session tracking for anonymous polls and user ID for authenticated polls
- **FR-005**: System MUST automatically close voting when deadline expires, with no grace period or late submissions allowed
- **FR-006**: System MUST display a live countdown timer on poll pages showing time remaining until deadline (updated every 10 seconds)
- **FR-007**: System MUST calculate and display vote results showing vote count and percentage for each choice
- **FR-008**: System MUST support three result visibility modes: "Hidden until deadline", "Show live results", and "Creator only"
- **FR-009**: System MUST prevent voters from changing their vote after submission
- **FR-010**: System MUST show voters a confirmation of their submitted vote choice
- **FR-011**: System MUST prevent the same user from voting multiple times on the same poll
- **FR-012**: System MUST record vote timestamp for audit purposes (not visible to voters)
- **FR-013**: System MUST allow anonymous voting (no account required) via shareable link
- **FR-014**: System MUST require user authentication (email/password or social login) for poll creators to track their polls
- **FR-015**: System MUST lock result visibility configuration after the first vote is cast (cannot change from hidden to live mid-voting)
- **FR-016**: System MUST display "Poll closed" message when voters attempt to access expired polls
- **FR-017**: System MUST show final results automatically when "Hidden until deadline" polls expire
- **FR-018**: System MUST validate that deadline is a future timestamp (reject past dates)
- **FR-019**: System MUST handle timezone differences by storing all deadlines in UTC and displaying in user's local timezone
- **FR-020**: System MUST show total vote count and participation metrics on poll results page

### Key Entities

- **Poll**: Represents a voting question with multiple choice options. Contains question text, list of answer choices, deadline timestamp (UTC), creation timestamp, creator reference, unique shareable URL, result visibility mode, and current status (active/closed). A poll can have 2-10 choices and must have a future deadline.

- **Vote**: Represents a single vote submission. Contains reference to poll, selected choice reference, voter identifier (user ID or anonymous session token), vote timestamp (UTC), and IP address (for duplicate detection). Each vote is immutable once submitted. Related to exactly one poll and one choice.

- **Choice**: Represents one possible answer option in a poll. Contains choice text (max 200 characters), display order (1-10), and reference to parent poll. Belongs to exactly one poll.

- **User** (Poll Creator): Represents an authenticated poll creator. Contains email, hashed password, account creation date, and list of polls they've created. Can create multiple polls. Authentication required only for creators, not voters.

- **VoteSession** (Anonymous Voter Tracking): Represents an anonymous voting session. Contains unique session token, browser fingerprint hash, IP address, and creation timestamp. Used to enforce one-vote-per-person for polls that don't require voter authentication. Session tokens expire after 30 days.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Poll creators can create and publish a poll with deadline in under 2 minutes from account creation
- **SC-002**: Voters can access a poll via shareable link and cast their vote in under 30 seconds
- **SC-003**: System enforces one-vote-per-user constraint with 99.9% accuracy (prevents duplicate votes)
- **SC-004**: Voting is automatically disabled within 1 second of deadline expiration
- **SC-005**: System handles at least 100 concurrent voters on a single poll without response time exceeding 500ms
- **SC-006**: Real-time results update within 2 seconds of vote submission for all active viewers
- **SC-007**: 95% of poll participants successfully cast their vote on first attempt (low error rate)
- **SC-008**: Poll links remain functional and accessible 24/7 until manually deleted by creator
- **SC-009**: Zero votes are lost or corrupted during concurrent voting scenarios
- **SC-010**: Countdown timers display accurate time remaining with less than 10 second drift from server time
