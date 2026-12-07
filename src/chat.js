import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://fmrvziptiqwwrocapftc.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZtcnZ6aXB0aXF3d3JvY2FwZnRjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ4NDk3ODUsImV4cCI6MjExMDQyNTc4NX0.eaUj45Upz4q0yhZul7LUMbQE-EFx-Sq8bFre27o22K4";
const GIPHY_API_KEY = "fxgcDo3Muqp7wDqzjdEWQz1ge59Htxaq";

(function () {
  const elements = {
    setup: document.getElementById("chat-setup"),
    auth: document.getElementById("chat-auth"),
    authTitle: document.getElementById("chat-auth-title"),
    authForm: document.getElementById("chat-auth-form"),
    usernameField: document.getElementById("chat-username-field"),
    username: document.getElementById("chat-username"),
    signupBio: document.getElementById("chat-signup-bio"),
    email: document.getElementById("chat-email"),
    emailLabel: document.getElementById("chat-email-label"),
    emailHelp: document.getElementById("chat-email-help"),
    password: document.getElementById("chat-password"),
    authSubmit: document.getElementById("chat-auth-submit"),
    authToggle: document.getElementById("chat-auth-toggle"),
    room: document.getElementById("chat-room"),
    status: document.getElementById("chat-status"),
    connection: document.getElementById("chat-connection"),
    signout: document.getElementById("chat-signout"),
    channels: document.getElementById("chat-channel-list"),
    createChannelToggle: document.getElementById("chat-create-channel-toggle"),
    createChannelForm: document.getElementById("chat-create-channel-form"),
    channelName: document.getElementById("chat-channel-name"),
    addFriendToggle: document.getElementById("chat-add-friend-toggle"),
    addFriendForm: document.getElementById("chat-add-friend-form"),
    friendUsername: document.getElementById("chat-friend-username"),
    requests: document.getElementById("chat-friend-requests"),
    friends: document.getElementById("chat-friend-list"),
    createGroupToggle: document.getElementById("chat-create-group-toggle"),
    createGroupForm: document.getElementById("chat-create-group-form"),
    groupName: document.getElementById("chat-group-name"),
    groupFriends: document.getElementById("chat-group-friends"),
    addGroupFriends: document.getElementById("chat-group-add-selected"),
    groupPickerLabel: document.getElementById("chat-group-friend-picker-label"),
    selectedGroupFriends: document.getElementById("chat-selected-friends"),
    groups: document.getElementById("chat-group-list"),
    ownerPanel: document.getElementById("chat-owner-panel"),
    members: document.getElementById("chat-member-list"),
    roomContext: document.getElementById("chat-room-context"),
    activeTitle: document.getElementById("chat-active-title"),
    activeConversation: document.getElementById("chat-active-conversation"),
    messages: document.getElementById("chat-messages"),
    roomStatus: document.getElementById("chat-room-status"),
    messageForm: document.getElementById("chat-message-form"),
    messageInput: document.getElementById("chat-message-input"),
    sendButton: document.getElementById("chat-send-button"),
    emojiToggle: document.getElementById("chat-emoji-toggle"),
    emojiPicker: document.getElementById("chat-emoji-picker"),
    gifToggle: document.getElementById("chat-gif-toggle"),
    gifPicker: document.getElementById("chat-gif-picker"),
    gifSearchForm: document.getElementById("chat-gif-search-form"),
    gifSearchInput: document.getElementById("chat-gif-search-input"),
    gifResults: document.getElementById("chat-gif-results"),
    gifPreview: document.getElementById("chat-gif-preview"),
    gifPreviewImage: document.getElementById("chat-gif-preview-image"),
    gifPreviewLabel: document.getElementById("chat-gif-preview-label"),
    removeGif: document.getElementById("chat-remove-gif"),
    profileDialog: document.getElementById("chat-profile-dialog"),
    profileAvatar: document.getElementById("chat-profile-avatar"),
    profileUsername: document.getElementById("chat-profile-username"),
    profileBio: document.getElementById("chat-profile-bio"),
    profileBioForm: document.getElementById("chat-profile-bio-form"),
    profileBioInput: document.getElementById("chat-profile-bio-input"),
    profileEdit: document.getElementById("chat-profile-edit"),
    profileAction: document.getElementById("chat-profile-action"),
    profileSecondary: document.getElementById("chat-profile-secondary"),
    profileStatus: document.getElementById("chat-profile-status"),
    profileClose: document.getElementById("chat-profile-close"),
    moderationDialog: document.getElementById("chat-moderation-dialog"),
    moderationForm: document.getElementById("chat-moderation-form"),
    moderationTitle: document.getElementById("chat-moderation-title"),
    moderationMember: document.getElementById("chat-moderation-member"),
    moderationAction: document.getElementById("chat-moderation-action"),
    moderationDurationField: document.getElementById("chat-moderation-duration-field"),
    moderationDuration: document.getElementById("chat-moderation-duration"),
    moderationReason: document.getElementById("chat-moderation-reason"),
    moderationStatus: document.getElementById("chat-moderation-status"),
    moderationClose: document.getElementById("chat-moderation-close")
  };
  let client = null;
  let session = null;
  let profile = null;
  let isOwner = false;
  let isBanned = false;
  let isMuted = false;
  let activeBan = null;
  let activeMute = null;
  let sanctionTimeout = null;
  let authMode = "signin";
  let realtimeChannel = null;
  let channels = [];
  let friends = [];
  let selectedGroupFriendIds = new Set();
  let profileTarget = null;
  let profileRelationship = null;
  let moderationTarget = null;
  let conversationCache = [];
  let activeConversation = null;
  let pendingGif = null;
  let isSending = false;

  function setStatus(message, isError) {
    elements.status.textContent = message;
    elements.status.classList.toggle("is-error", Boolean(isError));
  }

  function setRoomStatus(message) {
    elements.roomStatus.textContent = message;
  }

  function errorMessage(error) {
    return error && error.message ? error.message : "Something went wrong. Please try again.";
  }

  function showConnectionState() {
    const configured = Boolean(client);
    elements.setup.hidden = configured;
    elements.auth.hidden = !configured || Boolean(session);
    elements.room.hidden = !configured || !session || !profile;
    elements.connection.textContent = session && profile
      ? "Signed in as " + profile.username
      : configured ? "Connected" : "Not connected";
    elements.signout.hidden = !session;
  }

  function setAuthMode(mode) {
    authMode = mode;
    const signingUp = mode === "signup";
    elements.authTitle.textContent = signingUp ? "Create your account" : "Sign in";
    elements.authSubmit.textContent = signingUp ? "Create account" : "Sign in";
    elements.usernameField.hidden = !signingUp;
    elements.username.required = signingUp;
    elements.emailLabel.textContent = signingUp ? "Email (optional)" : "Email or Username";
    elements.email.type = signingUp ? "email" : "text";
    elements.email.name = signingUp ? "email" : "identifier";
    elements.email.required = false;
    elements.email.autocomplete = signingUp ? "email" : "username";
    elements.email.placeholder = signingUp ? "you@example.com (optional)" : "Email or username";
    elements.emailHelp.hidden = !signingUp;
    elements.password.autocomplete = signingUp ? "new-password" : "current-password";
    elements.authToggle.textContent = signingUp ? "Already have an account? Sign in" : "Create an account";
  }

  function clearRealtime() {
    if (client && realtimeChannel) client.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }

  function makeButton(className, label, title) {
    const button = document.createElement("button");
    button.className = className;
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-label", title || label);
    if (title) button.title = title;
    return button;
  }

  function makeAvatar(username, className) {
    const avatar = document.createElement("span");
    avatar.className = className || "chat-avatar";
    avatar.textContent = username ? username.charAt(0).toUpperCase() : "?";
    avatar.setAttribute("aria-hidden", "true");
    return avatar;
  }

  function makeUserLink(user, className) {
    const button = makeButton(className || "chat-user-link", "", "View " + user.username + "'s profile");
    const name = document.createElement("span");
    name.textContent = user.username;
    button.append(makeAvatar(user.username), name);
    button.addEventListener("click", function () { openUserProfile(user); });
    return button;
  }

  function renderChannels() {
    elements.channels.replaceChildren();
    channels.forEach(function (channel) {
      const button = makeButton(
        "chat-channel-button" + (activeConversation && activeConversation.type === "channel" && activeConversation.id === channel.id ? " is-active" : ""),
        "# " + channel.name
      );
      button.addEventListener("click", function () {
        activateConversation({ type: "channel", id: channel.id, name: channel.name });
      });
      elements.channels.appendChild(button);
    });
  }

  function renderConversationButton(container, conversation, title, type) {
    const isActive = activeConversation
      && activeConversation.type === type
      && activeConversation.id === conversation.id;
    const button = makeButton("chat-friend-button" + (isActive ? " is-active" : ""), title);
    button.addEventListener("click", function () {
      activateConversation({
        type: type,
        id: conversation.id,
        name: title,
        peerId: conversation.peerId || null
      });
    });
    container.appendChild(button);
  }

  function renderSocialLists(requestRows, profilesById) {
    elements.requests.replaceChildren();
    const incoming = requestRows.filter(function (request) {
      return request.addressee_id === session.user.id && request.status === "pending";
    });
    const outgoing = requestRows.filter(function (request) {
      return request.requester_id === session.user.id && request.status === "pending";
    });
    incoming.forEach(function (request) {
      const user = profilesById.get(request.requester_id);
      if (!user) return;
      const row = document.createElement("div");
      row.className = "chat-request-row";
      const name = makeUserLink(user);
      const accept = makeButton("chat-request-action", "✓", "Accept friend request from " + user.username);
      const decline = makeButton("chat-request-action is-muted", "×", "Decline friend request from " + user.username);
      accept.addEventListener("click", function () { respondToFriendRequest(request, true); });
      decline.addEventListener("click", function () { respondToFriendRequest(request, false); });
      row.append(name, accept, decline);
      elements.requests.appendChild(row);
    });
    outgoing.forEach(function (request) {
      const user = profilesById.get(request.addressee_id);
      if (!user) return;
      const row = document.createElement("div");
      row.className = "chat-pending-row";
      const name = makeUserLink(user);
      const pending = document.createElement("span");
      pending.textContent = "Pending";
      const cancel = makeButton("chat-request-action is-muted", "×", "Cancel friend request to " + user.username);
      cancel.addEventListener("click", function () { respondToFriendRequest(request, false); });
      row.append(name, pending, cancel);
      elements.requests.appendChild(row);
    });
    if (!elements.requests.children.length) {
      const empty = document.createElement("p");
      empty.className = "chat-list-empty";
      empty.textContent = "No pending requests";
      elements.requests.appendChild(empty);
    }

    elements.friends.replaceChildren();
    friends.forEach(function (friend) {
      const row = document.createElement("div");
      row.className = "chat-social-entry";
      row.appendChild(makeUserLink(friend, "chat-user-link chat-friend-profile"));
      const message = makeButton("chat-request-action", "↗", "Message " + friend.username);
      message.addEventListener("click", function () { openDirectMessage(friend); });
      row.appendChild(message);
      elements.friends.appendChild(row);
    });
    if (!friends.length) {
      const empty = document.createElement("p");
      empty.className = "chat-list-empty";
      empty.textContent = "Add a friend to start a DM";
      elements.friends.appendChild(empty);
    }
  }

  async function loadSocialData() {
    if (!session) return;
    const result = await client
      .from("chat_friendships")
      .select("id, requester_id, addressee_id, status")
      .or("requester_id.eq." + session.user.id + ",addressee_id.eq." + session.user.id);
    if (result.error) {
      setStatus("Could not load friends: " + errorMessage(result.error), true);
      return;
    }
    const requestRows = result.data || [];
    const friendRows = requestRows.filter(function (row) { return row.status === "accepted"; });
    const userIds = new Set();
    requestRows.forEach(function (row) {
      userIds.add(row.requester_id);
      userIds.add(row.addressee_id);
    });
    const otherIds = Array.from(userIds).filter(function (id) { return id !== session.user.id; });
    let profileRows = [];
    if (otherIds.length) {
      const profileResult = await client.from("chat_profiles").select("id, username, bio").in("id", otherIds);
      if (profileResult.error) {
        setStatus("Could not load friend names: " + errorMessage(profileResult.error), true);
        return;
      }
      profileRows = profileResult.data || [];
    }
    const profilesById = new Map(profileRows.map(function (row) {
      return [row.id, row];
    }));
    friends = friendRows.map(function (row) {
      const id = row.requester_id === session.user.id ? row.addressee_id : row.requester_id;
      return profilesById.get(id) || { id: id, username: "Unknown user", bio: "" };
    });
    const friendIds = new Set(friends.map(function (friend) { return friend.id; }));
    selectedGroupFriendIds = new Set(Array.from(selectedGroupFriendIds).filter(function (id) {
      return friendIds.has(id);
    }));
    renderSocialLists(requestRows, profilesById);
    renderGroupFriendChoices();
    renderSelectedGroupFriends();
    await loadConversations();
  }

  async function respondToFriendRequest(request, accepted) {
    const ownRequest = request.requester_id === session.user.id;
    const result = accepted
      ? await client.from("chat_friendships").update({ status: "accepted" }).eq("id", request.id)
      : await client.from("chat_friendships").delete().eq("id", request.id);
    if (result.error) {
      setStatus("Could not update friend request: " + errorMessage(result.error), true);
      return;
    }
    setStatus(accepted ? "Friend request accepted." : ownRequest ? "Friend request canceled." : "Friend request declined.");
    await loadSocialData();
    if (profileTarget && elements.profileDialog.open) await openUserProfile(profileTarget, true);
  }

  function renderGroupFriendChoices() {
    elements.groupFriends.replaceChildren();
    const availableFriends = friends.filter(function (friend) {
      return !selectedGroupFriendIds.has(friend.id);
    });
    if (!availableFriends.length) {
      const empty = document.createElement("p");
      empty.className = "chat-list-empty";
      empty.textContent = friends.length ? "All friends have been added." : "Add friends before making a group.";
      elements.groupFriends.appendChild(empty);
      return;
    }
    availableFriends.forEach(function (friend) {
      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = friend.id;
      const name = document.createElement("span");
      name.textContent = friend.username;
      label.append(checkbox, name);
      elements.groupFriends.appendChild(label);
    });
  }

  function renderSelectedGroupFriends() {
    elements.selectedGroupFriends.replaceChildren();
    const selected = friends.filter(function (friend) {
      return selectedGroupFriendIds.has(friend.id);
    });
    selected.forEach(function (friend) {
      const chip = document.createElement("span");
      chip.className = "chat-selected-friend";
      const name = document.createElement("span");
      name.textContent = friend.username;
      const remove = makeButton("", "×", "Remove " + friend.username + " from group");
      remove.addEventListener("click", function () {
        selectedGroupFriendIds.delete(friend.id);
        renderGroupFriendChoices();
        renderSelectedGroupFriends();
      });
      chip.append(name, remove);
      elements.selectedGroupFriends.appendChild(chip);
    });
    elements.groupPickerLabel.textContent = selected.length
      ? "Add more friends (" + selected.length + " selected)"
      : "Choose friends";
  }

  function addSelectedGroupFriends() {
    elements.groupFriends.querySelectorAll("input:checked").forEach(function (input) {
      selectedGroupFriendIds.add(input.value);
    });
    renderGroupFriendChoices();
    renderSelectedGroupFriends();
    const picker = elements.groupFriends.closest("details");
    if (picker) picker.open = false;
  }

  async function loadConversations() {
    const memberships = await client
      .from("chat_conversation_members")
      .select("conversation_id, user_id");
    if (memberships.error) {
      setStatus("Could not load messages: " + errorMessage(memberships.error), true);
      return;
    }
    const rows = memberships.data || [];
    const ownIds = Array.from(new Set(rows
      .filter(function (row) { return row.user_id === session.user.id; })
      .map(function (row) { return row.conversation_id; })));
    conversationCache = [];
    if (ownIds.length) {
      const result = await client
        .from("chat_conversations")
        .select("id, kind, name, created_by")
        .in("id", ownIds);
      if (result.error) {
        setStatus("Could not load conversations: " + errorMessage(result.error), true);
        return;
      }
      conversationCache = (result.data || []).map(function (conversation) {
        const participants = rows
          .filter(function (row) { return row.conversation_id === conversation.id; })
          .map(function (row) { return row.user_id; });
        const peerId = participants.find(function (id) { return id !== session.user.id; }) || null;
        const peer = friends.find(function (friend) { return friend.id === peerId; });
        return {
          id: conversation.id,
          kind: conversation.kind,
          name: conversation.kind === "group" ? conversation.name : (peer ? peer.username : "Direct message"),
          peerId: peerId,
          participants: participants
        };
      });
    }
    elements.groups.replaceChildren();
    conversationCache.filter(function (conversation) { return conversation.kind === "group"; }).forEach(function (conversation) {
      renderConversationButton(elements.groups, conversation, conversation.name, "conversation");
    });
    if (!elements.groups.children.length) {
      const empty = document.createElement("p");
      empty.className = "chat-list-empty";
      empty.textContent = "No group chats yet";
      elements.groups.appendChild(empty);
    }
  }

  async function createFriendRequest(target) {
    if (!target || target.id === session.user.id) {
      setStatus("You cannot add yourself as a friend.", true);
      return;
    }
    const existing = await client
      .from("chat_friendships")
      .select("id, requester_id, addressee_id, status")
      .or("and(requester_id.eq." + session.user.id + ",addressee_id.eq." + target.id + "),and(requester_id.eq." + target.id + ",addressee_id.eq." + session.user.id + ")")
      .maybeSingle();
    if (existing.error) {
      setStatus("Could not check friend status: " + errorMessage(existing.error), true);
      return;
    }
    if (existing.data) {
      setStatus(existing.data.status === "accepted"
        ? "You are already friends."
        : existing.data.addressee_id === session.user.id
          ? "That person already sent you a request. Accept it in Friend Requests."
          : "A friend request is already pending.");
      return;
    }
    const result = await client.from("chat_friendships").insert({
      requester_id: session.user.id,
      addressee_id: target.id,
      status: "pending"
    });
    if (result.error) {
      setStatus("Could not send friend request: " + errorMessage(result.error), true);
      return;
    }
    setStatus("Friend request sent to " + target.username + ".");
    await loadSocialData();
    if (profileTarget && elements.profileDialog.open) await openUserProfile(profileTarget, true);
  }

  async function sendFriendRequest(event) {
    event.preventDefault();
    const username = elements.friendUsername.value.trim();
    if (!username) return;
    if (!/^[A-Za-z0-9_]{3,24}$/.test(username)) {
      setStatus("Enter a username using 3–24 letters, numbers, or underscores.", true);
      return;
    }
    const targetResult = await client
      .from("chat_profiles")
      .select("id, username, bio")
      .eq("username", username)
      .maybeSingle();
    if (targetResult.error) {
      setStatus("Could not find that account: " + errorMessage(targetResult.error), true);
      return;
    }
    const target = targetResult.data;
    if (!target) {
      setStatus("No account found with that username.", true);
      return;
    }
    elements.friendUsername.value = "";
    elements.addFriendForm.hidden = true;
    await createFriendRequest(target);
  }

  async function openUserProfile(user, keepDialogOpen) {
    if (!user || !user.id) return;
    const result = await client.from("chat_profiles")
      .select("id, username, bio")
      .eq("id", user.id)
      .maybeSingle();
    if (result.error || !result.data) {
      setStatus("Could not load this profile: " + errorMessage(result.error), true);
      return;
    }
    profileTarget = result.data;
    elements.profileAvatar.textContent = profileTarget.username.charAt(0).toUpperCase();
    elements.profileUsername.textContent = profileTarget.username;
    elements.profileBio.textContent = profileTarget.bio || "No bio yet.";
    elements.profileBioInput.value = profileTarget.bio || "";
    elements.profileBioForm.hidden = true;
    elements.profileEdit.hidden = profileTarget.id !== session.user.id;
    elements.profileStatus.textContent = "";
    elements.profileStatus.classList.remove("is-success");
    profileRelationship = null;
    if (profileTarget.id !== session.user.id) {
      const relationshipResult = await client.from("chat_friendships")
        .select("id, requester_id, addressee_id, status")
        .or("and(requester_id.eq." + session.user.id + ",addressee_id.eq." + profileTarget.id + "),and(requester_id.eq." + profileTarget.id + ",addressee_id.eq." + session.user.id + ")")
        .maybeSingle();
      if (relationshipResult.error) {
        setStatus("Could not check friend status: " + errorMessage(relationshipResult.error), true);
        return;
      }
      profileRelationship = relationshipResult.data;
    }
    const isSelf = profileTarget.id === session.user.id;
    elements.profileAction.hidden = isSelf;
    elements.profileSecondary.hidden = isSelf;
    if (isSelf) {
      elements.profileEdit.textContent = "Edit bio";
      if (!keepDialogOpen && !elements.profileDialog.open) elements.profileDialog.showModal();
      return;
    }
    if (!profileRelationship) {
      elements.profileAction.textContent = "Add friend";
      elements.profileSecondary.hidden = true;
    } else if (profileRelationship.status === "accepted") {
      elements.profileAction.textContent = "Unadd friend";
      elements.profileSecondary.textContent = "Message";
      elements.profileSecondary.hidden = false;
    } else if (profileRelationship.requester_id === session.user.id) {
      elements.profileAction.textContent = "Cancel request";
      elements.profileSecondary.hidden = true;
    } else {
      elements.profileAction.textContent = "Accept request";
      elements.profileSecondary.textContent = "Deny request";
      elements.profileSecondary.hidden = false;
    }
    if (!keepDialogOpen && !elements.profileDialog.open) elements.profileDialog.showModal();
  }

  async function runProfileAction() {
    if (!profileTarget || profileTarget.id === session.user.id) return;
    if (!profileRelationship) {
      await createFriendRequest(profileTarget);
      return;
    }
    if (profileRelationship.status === "accepted") {
      if (!window.confirm("Unadd " + profileTarget.username + "?")) return;
      const result = await client.from("chat_friendships").delete().eq("id", profileRelationship.id);
      if (result.error) {
        elements.profileStatus.textContent = "Could not unadd friend: " + errorMessage(result.error);
        return;
      }
      setStatus(profileTarget.username + " was removed from your friends.");
      await loadSocialData();
      await openUserProfile(profileTarget, true);
      return;
    }
    const accepted = profileRelationship.addressee_id === session.user.id;
    await respondToFriendRequest(profileRelationship, accepted);
  }

  async function runProfileSecondaryAction() {
    if (!profileTarget || !profileRelationship) return;
    if (profileRelationship.status === "accepted") {
      await openDirectMessage(profileTarget);
      elements.profileDialog.close();
      return;
    }
    if (profileRelationship.addressee_id === session.user.id) {
      await respondToFriendRequest(profileRelationship, false);
    }
  }

  async function saveProfileBio(event) {
    event.preventDefault();
    if (!profile || !profileTarget || profileTarget.id !== session.user.id) return;
    const bio = elements.profileBioInput.value.trim();
    const result = await client.from("chat_profiles")
      .update({ bio: bio })
      .eq("id", session.user.id);
    if (result.error) {
      elements.profileStatus.classList.remove("is-success");
      elements.profileStatus.textContent = "Could not save your bio: " + errorMessage(result.error);
      return;
    }
    profile.bio = bio;
    profileTarget.bio = bio;
    elements.profileBio.textContent = bio || "No bio yet.";
    elements.profileBioForm.hidden = true;
    elements.profileStatus.textContent = "Bio saved.";
    elements.profileStatus.classList.add("is-success");
  }

  async function openDirectMessage(friend) {
    let conversation = conversationCache.find(function (item) {
      return item.kind === "dm" && item.participants.length === 2 && item.participants.includes(friend.id);
    });
    if (!conversation) {
      const inserted = await client.from("chat_conversations")
        .insert({ kind: "dm", created_by: session.user.id })
        .select("id, kind, name, created_by")
        .single();
      if (inserted.error) {
        setStatus("Could not start direct message: " + errorMessage(inserted.error), true);
        return;
      }
      const membersResult = await client.from("chat_conversation_members").insert([
        { conversation_id: inserted.data.id, user_id: session.user.id },
        { conversation_id: inserted.data.id, user_id: friend.id }
      ]);
      if (membersResult.error) {
        setStatus("Could not add the friend to this conversation: " + errorMessage(membersResult.error), true);
        return;
      }
      conversation = {
        id: inserted.data.id,
        kind: "dm",
        name: friend.username,
        peerId: friend.id,
        participants: [session.user.id, friend.id]
      };
      conversationCache.push(conversation);
    }
    activateConversation({
      type: "conversation",
      id: conversation.id,
      name: friend.username,
      peerId: friend.id
    });
  }

  async function createGroup(event) {
    event.preventDefault();
    const name = elements.groupName.value.trim();
    const selectedIds = Array.from(selectedGroupFriendIds);
    if (!name || !selectedIds.length) {
      setStatus("Give the group a name and choose at least one friend.", true);
      return;
    }
    const inserted = await client.from("chat_conversations")
      .insert({ kind: "group", name: name, created_by: session.user.id })
      .select("id, kind, name, created_by")
      .single();
    if (inserted.error) {
      setStatus("Could not create group chat: " + errorMessage(inserted.error), true);
      return;
    }
    const participants = [session.user.id].concat(selectedIds);
    const membersResult = await client.from("chat_conversation_members").insert(
      participants.map(function (userId) {
        return { conversation_id: inserted.data.id, user_id: userId };
      })
    );
    if (membersResult.error) {
      setStatus("Group was created but friends could not be added: " + errorMessage(membersResult.error), true);
      return;
    }
    elements.groupName.value = "";
    elements.createGroupForm.reset();
    selectedGroupFriendIds.clear();
    elements.createGroupForm.hidden = true;
    const picker = elements.groupFriends.closest("details");
    if (picker) picker.open = false;
    renderGroupFriendChoices();
    renderSelectedGroupFriends();
    await loadConversations();
    const group = conversationCache.find(function (item) { return item.id === inserted.data.id; });
    if (group) activateConversation({ type: "conversation", id: group.id, name: group.name });
    setStatus("Group chat created.");
  }

  function activateConversation(conversation) {
    activeConversation = conversation;
    elements.activeConversation.hidden = false;
    elements.roomContext.textContent = conversation.type === "channel"
      ? "UNSEEN COMMUNITY"
      : conversation.name;
    elements.activeTitle.textContent = conversation.type === "channel"
      ? "# " + conversation.name
      : conversation.name;
    elements.messageInput.placeholder = conversation.type === "channel"
      ? "Message #" + conversation.name
      : "Message " + conversation.name;
    elements.messageInput.disabled = isBanned || isMuted;
    elements.sendButton.disabled = isBanned || isMuted;
    elements.emojiToggle.disabled = isBanned || isMuted;
    elements.gifToggle.disabled = isBanned || isMuted;
    renderChannels();
    elements.roomStatus.textContent = "";
    elements.gifPicker.hidden = true;
    elements.emojiPicker.hidden = true;
    loadMessages();
  }

  function validGiphyUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:"
        && /^media\d+\.giphy\.com$/i.test(url.hostname)
        && /^\/media\/[A-Za-z0-9_-]+\/.+\.gif$/i.test(url.pathname);
    } catch (error) {
      return false;
    }
  }

  async function loadMessages() {
    if (!client || !session || !activeConversation) return;
    let query = client
      .from("chat_messages")
      .select("id, user_id, body, gif_url, gif_alt, created_at, chat_profiles(username, bio)");
    query = activeConversation.type === "channel"
      ? query.eq("channel_id", activeConversation.id)
      : query.eq("conversation_id", activeConversation.id);
    const result = await query.order("created_at", { ascending: false }).limit(100);
    if (result.error) {
      setRoomStatus("Could not load messages: " + errorMessage(result.error));
      return;
    }
    let moderationRows = [];
    let moderationError = "";
    if (activeConversation.type === "channel") {
      const moderationResult = await client.from("chat_moderation_logs")
        .select("id, action, target_username, moderator_username, reason, duration_minutes, expires_at, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (moderationResult.error) {
        moderationError = "Could not load moderation history: " + errorMessage(moderationResult.error);
      } else {
        moderationRows = (moderationResult.data || []).reverse();
      }
    }
    renderMessages((result.data || []).reverse(), moderationRows);
    setRoomStatus(sanctionStatus() || moderationError);
  }

  function formatDuration(minutes) {
    const units = [
      { minutes: 525600, label: "year" },
      { minutes: 1440, label: "day" },
      { minutes: 60, label: "hour" },
      { minutes: 1, label: "minute" }
    ];
    const unit = units.find(function (item) { return minutes % item.minutes === 0; });
    if (!unit) return minutes + " minutes";
    const value = minutes / unit.minutes;
    return value + " " + unit.label + (value === 1 ? "" : "s");
  }

  function sanctionDescription(kind, record) {
    if (!record) return "";
    const expires = record.expires_at
      ? " until " + new Date(record.expires_at).toLocaleString()
      : " permanently";
    const reason = record.reason ? " Reason: " + record.reason : "";
    return "You are " + kind + " from chat" + expires + "." + reason;
  }

  function sanctionStatus() {
    if (isBanned) return sanctionDescription("banned", activeBan);
    if (isMuted) return sanctionDescription("muted", activeMute);
    return "";
  }

  function moderationDescription(record) {
    const duration = record.duration_minutes === null
      ? "permanently"
      : "for " + formatDuration(record.duration_minutes);
    const actionText = {
      ban: record.duration_minutes === null ? "permanently banned" : "banned " + duration,
      unban: "unbanned",
      mute: record.duration_minutes === null ? "permanently muted" : "muted " + duration,
      unmute: "unmuted",
      warn: "warned"
    };
    const verb = actionText[record.action] || record.action;
    return record.target_username + " was " + verb + " by " + record.moderator_username
      + ". Reason: " + record.reason;
  }

  function renderMessages(rows, moderationRows) {
    elements.messages.replaceChildren();
    const entries = rows.map(function (row) {
      return { kind: "message", created_at: row.created_at, value: row };
    }).concat((moderationRows || []).map(function (row) {
      return { kind: "moderation", created_at: row.created_at, value: row };
    })).sort(function (first, second) {
      return new Date(first.created_at).getTime() - new Date(second.created_at).getTime();
    });
    entries.forEach(function (entry) {
      const item = document.createElement("li");
      if (entry.kind === "moderation") {
        item.className = "chat-system-message";
        const label = document.createElement("strong");
        label.textContent = "Moderation: ";
        item.append(label, document.createTextNode(moderationDescription(entry.value)));
        elements.messages.appendChild(item);
        return;
      }
      const message = entry.value;
      item.className = "chat-message";
      const user = message.chat_profiles || {};
      const usernameText = user.username || "Unknown user";
      const usernameProfile = {
        id: message.user_id,
        username: usernameText,
        bio: user.bio || ""
      };
      item.appendChild(makeAvatar(usernameText));
      const content = document.createElement("div");
      content.className = "chat-message-content";
      const heading = document.createElement("div");
      heading.className = "chat-message-meta";
      const username = makeButton("chat-user-link", usernameText, "View " + usernameText + "'s profile");
      username.addEventListener("click", function () { openUserProfile(usernameProfile); });
      const time = document.createElement("time");
      const date = new Date(message.created_at);
      time.dateTime = date.toISOString();
      time.textContent = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
      heading.append(username, time);
      content.appendChild(heading);
      if (message.body) {
        const body = document.createElement("p");
        body.textContent = message.body;
        content.appendChild(body);
      }
      if (message.gif_url && validGiphyUrl(message.gif_url)) {
        const gif = document.createElement("img");
        gif.className = "chat-message-gif";
        gif.src = message.gif_url;
        gif.alt = message.gif_alt || "GIF";
        gif.loading = "lazy";
        gif.referrerPolicy = "no-referrer";
        content.appendChild(gif);
      }
      item.appendChild(content);
      elements.messages.appendChild(item);
    });
    elements.messages.scrollTop = elements.messages.scrollHeight;
  }

  async function loadChannels() {
    const result = await client.from("chat_channels").select("id, name").order("name");
    if (result.error) {
      setStatus("Could not load channels: " + errorMessage(result.error), true);
      return;
    }
    channels = result.data || [];
    renderChannels();
    const selectedExists = activeConversation
      && activeConversation.type === "channel"
      && channels.some(function (channel) { return channel.id === activeConversation.id; });
    if (!selectedExists && (!activeConversation || activeConversation.type === "channel")) {
      if (channels.length) {
        activateConversation({ type: "channel", id: channels[0].id, name: channels[0].name });
      } else {
        activeConversation = null;
        elements.activeConversation.hidden = true;
        elements.activeTitle.textContent = "Unseen Community";
      }
    }
  }

  async function loadMembers() {
    if (!isOwner) return;
    const results = await Promise.all([
      client.from("chat_profiles").select("id, username, bio").order("username"),
      client.from("chat_bans").select("user_id, expires_at"),
      client.from("chat_mutes").select("user_id, expires_at")
    ]);
    const failedResult = results.find(function (result) { return result.error; });
    if (failedResult) {
      elements.members.textContent = "Could not load members: " + errorMessage(failedResult.error);
      return;
    }
    const bannedIds = new Set((results[1].data || []).filter(recordIsActive).map(function (ban) { return ban.user_id; }));
    const mutedIds = new Set((results[2].data || []).filter(recordIsActive).map(function (mute) { return mute.user_id; }));
    elements.members.replaceChildren();
    (results[0].data || []).forEach(function (member) {
      if (member.id === session.user.id) return;
      const row = document.createElement("div");
      row.className = "chat-member";
      const name = makeUserLink(member, "chat-user-link chat-member-profile");
      const status = document.createElement("span");
      status.className = "chat-member-status";
      status.textContent = [
        bannedIds.has(member.id) ? "Banned" : "",
        mutedIds.has(member.id) ? "Muted" : ""
      ].filter(Boolean).join(" · ");
      const button = makeButton("chat-member-action", "Manage", "Moderate " + member.username);
      button.addEventListener("click", function () {
        openModerationDialog(member, bannedIds.has(member.id) ? "unban" : mutedIds.has(member.id) ? "unmute" : "ban");
      });
      row.append(name);
      if (status.textContent) row.append(status);
      row.append(button);
      elements.members.appendChild(row);
    });
    if (!elements.members.children.length) {
      elements.members.textContent = "No other members yet.";
    }
  }

  function recordIsActive(record) {
    return !record.expires_at || Date.parse(record.expires_at) > Date.now();
  }

  function openModerationDialog(member, action) {
    if (!isOwner) return;
    moderationTarget = member;
    elements.moderationTitle.textContent = "Moderate " + member.username;
    elements.moderationMember.textContent = "The action, reason, moderator, and duration will be recorded in the chat.";
    elements.moderationAction.value = action;
    elements.moderationDuration.value = "";
    elements.moderationReason.value = "";
    elements.moderationStatus.textContent = "";
    updateModerationDurationField();
    elements.moderationDialog.showModal();
  }

  function updateModerationDurationField() {
    elements.moderationDurationField.hidden = !["ban", "mute"].includes(elements.moderationAction.value);
  }

  async function submitModeration(event) {
    event.preventDefault();
    if (!isOwner || !moderationTarget) return;
    const submitButton = elements.moderationForm.querySelector("button[type=submit]");
    submitButton.disabled = true;
    const action = elements.moderationAction.value;
    const duration = elements.moderationDuration.value;
    const result = await client.rpc("chat_moderate_user", {
      p_target_user: moderationTarget.id,
      p_action: action,
      p_reason: elements.moderationReason.value.trim(),
      p_duration_minutes: ["ban", "mute"].includes(action) && duration ? Number(duration) : null
    });
    submitButton.disabled = false;
    if (result.error) {
      elements.moderationStatus.textContent = "Could not record moderation action: " + errorMessage(result.error);
      return;
    }
    const actionLabel = {
      ban: "banned",
      unban: "unbanned",
      mute: "muted",
      unmute: "unmuted",
      warn: "warned"
    }[action];
    const message = moderationTarget.username + " was " + actionLabel + ".";
    elements.moderationDialog.close();
    setStatus(message);
    await Promise.all([loadMembers(), activeConversation ? loadMessages() : Promise.resolve()]);
  }

  async function checkBan() {
    const results = await Promise.all([
      client.from("chat_bans").select("user_id, reason, expires_at").eq("user_id", session.user.id).maybeSingle(),
      client.from("chat_mutes").select("user_id, reason, expires_at").eq("user_id", session.user.id).maybeSingle()
    ]);
    const failedResult = results.find(function (result) { return result.error; });
    if (failedResult) {
      setStatus("Could not verify chat access: " + errorMessage(failedResult.error), true);
      return;
    }
    activeBan = results[0].data && recordIsActive(results[0].data) ? results[0].data : null;
    activeMute = results[1].data && recordIsActive(results[1].data) ? results[1].data : null;
    isBanned = Boolean(activeBan);
    isMuted = Boolean(activeMute);
    const disabled = isBanned || isMuted;
    elements.messageInput.disabled = disabled;
    elements.sendButton.disabled = disabled;
    elements.emojiToggle.disabled = disabled;
    elements.gifToggle.disabled = disabled;
    if (disabled) {
      elements.gifPicker.hidden = true;
      elements.emojiPicker.hidden = true;
    }
    if (sanctionTimeout) window.clearTimeout(sanctionTimeout);
    const expiryTimes = [activeBan, activeMute].filter(Boolean).map(function (record) {
      return record.expires_at ? Date.parse(record.expires_at) : null;
    }).filter(function (time) { return time && time > Date.now(); });
    if (expiryTimes.length) {
      const delay = Math.min.apply(null, expiryTimes) - Date.now();
      sanctionTimeout = window.setTimeout(checkBan, Math.min(delay + 100, 2147483647));
    }
    if (activeConversation) setRoomStatus(sanctionStatus());
  }

  function subscribeToChanges() {
    clearRealtime();
    realtimeChannel = client.channel("chat-live-" + session.user.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, function (payload) {
        if (!activeConversation) return;
        if (activeConversation.type === "channel" && payload.new.channel_id === activeConversation.id) loadMessages();
        if (activeConversation.type === "conversation" && payload.new.conversation_id === activeConversation.id) loadMessages();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_channels" }, loadChannels)
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_friendships" }, function () {
        loadSocialData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_conversations" }, loadConversations)
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_conversation_members" }, loadConversations)
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_bans", filter: "user_id=eq." + session.user.id }, checkBan)
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_mutes", filter: "user_id=eq." + session.user.id }, checkBan)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_moderation_logs" }, function () {
        if (activeConversation && activeConversation.type === "channel") loadMessages();
        if (isOwner) loadMembers();
      })
      .subscribe(function (status) {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setStatus("Live updates could not connect. Check your Supabase Realtime setup.", true);
        }
      });
  }

  async function loadSession() {
    if (!client) return;
    const sessionResult = await client.auth.getSession();
    if (sessionResult.error) {
      setStatus("Could not restore your sign-in: " + errorMessage(sessionResult.error), true);
      return;
    }
    session = sessionResult.data.session;
    profile = null;
    isOwner = false;
    isBanned = false;
    isMuted = false;
    activeBan = null;
    activeMute = null;
    friends = [];
    activeConversation = null;
    if (sanctionTimeout) window.clearTimeout(sanctionTimeout);
    clearRealtime();
    elements.ownerPanel.hidden = true;
    showConnectionState();
    if (!session) return;

    const profileResult = await client.from("chat_profiles").select("id, username, bio").eq("id", session.user.id).maybeSingle();
    if (profileResult.error || !profileResult.data) {
      setStatus("Could not load your profile. Verify the setup SQL, then sign out and in again.", true);
      return;
    }
    profile = profileResult.data;
    const settingsResult = await client.from("chat_settings").select("owner_id").eq("id", true).maybeSingle();
    if (settingsResult.error) {
      setStatus("Could not verify owner permissions: " + errorMessage(settingsResult.error), true);
      return;
    }
    isOwner = Boolean(settingsResult.data && settingsResult.data.owner_id === session.user.id);
    showConnectionState();
    elements.createChannelToggle.hidden = !isOwner;
    elements.ownerPanel.hidden = !isOwner;
    await checkBan();
    await Promise.all([loadChannels(), loadSocialData(), loadMembers()]);
    subscribeToChanges();
    setStatus(isOwner ? "Welcome, Steezy. Owner permissions are enabled." : "");
  }

  function appendEmoji(emoji) {
    const input = elements.messageInput;
    const start = input.selectionStart || input.value.length;
    const end = input.selectionEnd || start;
    input.setRangeText(emoji, start, end, "end");
    input.focus();
  }

  function setPendingGif(gif) {
    pendingGif = gif;
    elements.gifPreview.hidden = !gif;
    if (gif) {
      elements.gifPreviewImage.src = gif.url;
      elements.gifPreviewImage.alt = gif.alt;
      elements.gifPreviewLabel.textContent = gif.alt;
    } else {
      elements.gifPreviewImage.removeAttribute("src");
      elements.gifPreviewImage.alt = "";
      elements.gifPreviewLabel.textContent = "";
    }
  }

  async function searchGifs(event) {
    event.preventDefault();
    const query = elements.gifSearchInput.value.trim();
    if (!query) {
      setRoomStatus("Enter a word or phrase to search GIFs.");
      return;
    }
    if (!GIPHY_API_KEY || GIPHY_API_KEY.includes("YOUR_")) {
      setRoomStatus("Add your GIPHY API key to src/chat.js to enable GIF search.");
      return;
    }
    elements.gifResults.textContent = "Searching GIPHY...";
    const params = new URLSearchParams({
      api_key: GIPHY_API_KEY,
      q: query,
      limit: "12",
      rating: "g"
    });
    try {
      const response = await fetch("https://api.giphy.com/v1/gifs/search?" + params.toString());
      if (!response.ok) throw new Error("GIPHY returned HTTP " + response.status + ".");
      const payload = await response.json();
      renderGifResults(payload.data || []);
    } catch (error) {
      elements.gifResults.textContent = "GIF search failed: " + errorMessage(error);
    }
  }

  function renderGifResults(results) {
    elements.gifResults.replaceChildren();
    const gifs = results.map(function (item) {
      const image = item.images && item.images.fixed_height;
      return image && validGiphyUrl(image.url)
        ? { url: image.url, alt: (item.title || "GIF").slice(0, 180) }
        : null;
    }).filter(Boolean);
    gifs.forEach(function (gif) {
      const button = makeButton("chat-gif-result", "", "Select GIF: " + gif.alt);
      const image = document.createElement("img");
      image.src = gif.url;
      image.alt = gif.alt;
      image.loading = "lazy";
      image.referrerPolicy = "no-referrer";
      button.appendChild(image);
      button.addEventListener("click", function () {
        setPendingGif(gif);
        elements.gifPicker.hidden = true;
        elements.messageInput.focus();
      });
      elements.gifResults.appendChild(button);
    });
    if (!gifs.length) elements.gifResults.textContent = "No GIFs found.";
  }

  async function sendMessage(event) {
    event.preventDefault();
    const body = elements.messageInput.value.trim();
    if ((!body && !pendingGif) || !activeConversation || isBanned || isMuted || isSending) return;
    isSending = true;
    elements.sendButton.disabled = true;
    const message = {
      user_id: session.user.id,
      body: body,
      gif_url: pendingGif ? pendingGif.url : null,
      gif_alt: pendingGif ? pendingGif.alt : null,
      channel_id: activeConversation.type === "channel" ? activeConversation.id : null,
      conversation_id: activeConversation.type === "conversation" ? activeConversation.id : null
    };
    const result = await client.from("chat_messages").insert(message);
    isSending = false;
    elements.sendButton.disabled = isBanned || isMuted;
    if (result.error) {
      setRoomStatus("Could not send message: " + errorMessage(result.error));
      return;
    }
    elements.messageInput.value = "";
    setPendingGif(null);
    elements.messageInput.focus();
  }

  elements.authForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    elements.authSubmit.disabled = true;
    setStatus("");
    try {
      const suppliedEmail = elements.email.value.trim();
      let result;
      let functionSession = null;
      if (authMode === "signup") {
        result = await client.auth.signUp({
          email: suppliedEmail || "user-" + crypto.randomUUID() + "@users.unseen.invalid",
          password: elements.password.value,
          options: {
            data: {
              username: elements.username.value.trim(),
              bio: elements.signupBio.value.trim()
            }
          }
        });
        if (result.error) {
          setStatus(errorMessage(result.error), true);
          return;
        }
        if (!result.data.session) {
          setStatus(suppliedEmail
            ? "Account created. Check your email to confirm it, then sign in."
            : "Email-less sign-up needs Email confirmation turned off in Supabase Authentication settings. Turn it off before creating this account.");
          return;
        }
      } else {
        const identifier = elements.email.value.trim();
        if (identifier.includes("@")) {
          result = await client.auth.signInWithPassword({
            email: identifier,
            password: elements.password.value
          });
        } else {
          const functionResult = await client.functions.invoke("chat-auth", {
            body: { username: identifier, password: elements.password.value }
          });
          if (functionResult.error) {
            let message = errorMessage(functionResult.error);
            const response = functionResult.error.context;
            if (response && typeof response.json === "function") {
              try {
                const payload = await response.json();
                if (payload && typeof payload.error === "string") message = payload.error;
              } catch (parseError) {
                console.error("Could not read the username sign-in error:", parseError);
              }
            }
            setStatus(message, true);
            return;
          }
          functionSession = functionResult.data && functionResult.data.session;
          if (!functionSession) {
            setStatus("Username sign-in did not return a session. Please try again.", true);
            return;
          }
          result = { data: { session: functionSession }, error: null };
        }
        if (result.error) {
          setStatus(errorMessage(result.error), true);
          return;
        }
      }
      if (authMode === "signin" && !functionSession) {
        await loadSession();
        return;
      }
      const sessionResult = await client.auth.setSession(functionSession || result.data.session);
      if (sessionResult.error) {
        setStatus("Could not complete sign-in: " + errorMessage(sessionResult.error), true);
        return;
      }
      await loadSession();
    } catch (error) {
      setStatus("Could not complete authentication: " + errorMessage(error), true);
    } finally {
      elements.authSubmit.disabled = false;
    }
  });

  elements.authToggle.addEventListener("click", function () {
    setAuthMode(authMode === "signin" ? "signup" : "signin");
  });
  elements.signout.addEventListener("click", async function () {
    const result = await client.auth.signOut();
    if (result.error) {
      setStatus("Could not sign out: " + errorMessage(result.error), true);
      return;
    }
    setStatus("You have signed out.");
  });
  elements.createChannelToggle.addEventListener("click", function () {
    elements.createChannelForm.hidden = !elements.createChannelForm.hidden;
    if (!elements.createChannelForm.hidden) elements.channelName.focus();
  });
  elements.createChannelForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!isOwner) return;
    const name = elements.channelName.value.trim().replace(/^#/, "");
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(name)) {
      setStatus("Channel names can use letters, numbers, underscores, and hyphens.", true);
      return;
    }
    const result = await client.from("chat_channels").insert({ name: name, created_by: session.user.id });
    if (result.error) {
      setStatus("Could not create channel: " + errorMessage(result.error), true);
      return;
    }
    elements.channelName.value = "";
    elements.createChannelForm.hidden = true;
    await loadChannels();
  });
  elements.addFriendToggle.addEventListener("click", function () {
    elements.addFriendForm.hidden = !elements.addFriendForm.hidden;
    if (!elements.addFriendForm.hidden) elements.friendUsername.focus();
  });
  elements.addFriendForm.addEventListener("submit", sendFriendRequest);
  elements.createGroupToggle.addEventListener("click", function () {
    elements.createGroupForm.hidden = !elements.createGroupForm.hidden;
    if (!elements.createGroupForm.hidden) elements.groupName.focus();
  });
  elements.createGroupForm.addEventListener("submit", createGroup);
  elements.addGroupFriends.addEventListener("click", addSelectedGroupFriends);
  elements.messageForm.addEventListener("submit", sendMessage);
  elements.emojiToggle.addEventListener("click", function () {
    elements.emojiPicker.hidden = !elements.emojiPicker.hidden;
    elements.gifPicker.hidden = true;
  });
  elements.emojiPicker.querySelectorAll("[data-chat-emoji]").forEach(function (button) {
    button.addEventListener("click", function () { appendEmoji(button.dataset.chatEmoji); });
  });
  elements.gifToggle.addEventListener("click", function () {
    elements.gifPicker.hidden = !elements.gifPicker.hidden;
    elements.emojiPicker.hidden = true;
    if (!elements.gifPicker.hidden) elements.gifSearchInput.focus();
  });
  elements.gifSearchForm.addEventListener("submit", searchGifs);
  elements.removeGif.addEventListener("click", function () { setPendingGif(null); });
  elements.profileAction.addEventListener("click", runProfileAction);
  elements.profileSecondary.addEventListener("click", runProfileSecondaryAction);
  elements.profileClose.addEventListener("click", function () { elements.profileDialog.close(); });
  elements.profileEdit.addEventListener("click", function () {
    elements.profileBioForm.hidden = !elements.profileBioForm.hidden;
    if (!elements.profileBioForm.hidden) elements.profileBioInput.focus();
  });
  elements.profileBioForm.addEventListener("submit", saveProfileBio);
  elements.moderationClose.addEventListener("click", function () { elements.moderationDialog.close(); });
  elements.moderationAction.addEventListener("change", updateModerationDurationField);
  elements.moderationForm.addEventListener("submit", submitModeration);

  setAuthMode("signin");
  const configured = SUPABASE_URL.startsWith("https://")
    && !SUPABASE_URL.includes("YOUR_")
    && SUPABASE_ANON_KEY.length > 0
    && !SUPABASE_ANON_KEY.includes("YOUR_");
  if (!configured) {
    showConnectionState();
    return;
  }
  try {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (error) {
    setStatus("Could not start Supabase: " + errorMessage(error), true);
    return;
  }
  showConnectionState();
  client.auth.onAuthStateChange(function () {
    window.setTimeout(loadSession, 0);
  });
  loadSession();
})();
