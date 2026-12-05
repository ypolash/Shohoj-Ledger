package com.shohoj.staff.ui.screens.community

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.shohoj.staff.data.model.CommunityAttachment
import com.shohoj.staff.data.model.CommunityMessage
import com.shohoj.staff.data.model.DirectoryPerson
import com.shohoj.staff.data.model.TaskItem
import com.shohoj.staff.ui.theme.*
import com.shohoj.staff.util.MediaUtils
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class, ExperimentalFoundationApi::class)
@Composable
fun CommunityChatScreen(
    channelId: String,
    channelName: String,
    channelType: String,
    onNavigateBack: () -> Unit,
    viewModel: CommunityViewModel = viewModel()
) {
    val uiState by viewModel.uiState.collectAsState()
    val context = LocalContext.current
    val coroutineScope = rememberCoroutineScope()
    val listState = rememberLazyListState()

    var inputText by remember { mutableStateOf("") }
    var selectedMessageForMenu by remember { mutableStateOf<CommunityMessage?>(null) }
    var showPinnedBanner by remember { mutableStateOf(true) }
    var fullscreenImageUrl by remember { mutableStateOf<String?>(null) }

    // Autocomplete queries for @mentions and #tasks
    val lastWord = remember(inputText) {
        val lastSpace = inputText.lastIndexOfAny(charArrayOf(' ', '\n'))
        if (lastSpace == -1) inputText else inputText.substring(lastSpace + 1)
    }

    val isMentionQuery = lastWord.startsWith("@")
    val mentionQuery = if (isMentionQuery) lastWord.removePrefix("@").lowercase() else ""

    val isTaskQuery = lastWord.startsWith("#")
    val taskQuery = if (isTaskQuery) lastWord.removePrefix("#").lowercase() else ""

    val matchingMembers = remember(
        mentionQuery,
        uiState.staffDirectory,
        uiState.memberDirectory,
        isMentionQuery,
        uiState.currentUserId,
        uiState.currentUserName,
        uiState.currentUserEmail
    ) {
        if (!isMentionQuery) emptyList<DirectoryPerson>()
        else {
            val myId = uiState.currentUserId.trim()
            val myEmpId = viewModel.getEmployeeId()?.trim() ?: ""
            val myDbId = viewModel.getEmployeeDbId()?.trim() ?: ""
            val myName = uiState.currentUserName.trim()
            val myEmail = uiState.currentUserEmail.trim().lowercase()
            val sessionEmail = viewModel.getSessionEmail()?.trim()?.lowercase() ?: ""

            val all = (uiState.staffDirectory + uiState.memberDirectory)
                .distinctBy { it.id }
                .filter { person ->
                    val pId = person.id.trim()
                    val pName = person.name.trim()
                    val pEmail = (person.email ?: "").trim().lowercase()

                    val isSelf = (myId.isNotBlank() && pId == myId) ||
                                 (myEmpId.isNotBlank() && pId == myEmpId) ||
                                 (myDbId.isNotBlank() && pId == myDbId) ||
                                 (myEmail.isNotBlank() && pEmail.isNotBlank() && pEmail == myEmail) ||
                                 (sessionEmail.isNotBlank() && pEmail.isNotBlank() && pEmail == sessionEmail) ||
                                 (myName.isNotBlank() && pName.equals(myName, ignoreCase = true)) ||
                                 pName.equals("Me", ignoreCase = true)
                    !isSelf
                }
            if (mentionQuery.isBlank()) all.take(5)
            else all.filter {
                it.name.lowercase().contains(mentionQuery) ||
                it.role.lowercase().contains(mentionQuery) ||
                (it.department != null && it.department.lowercase().contains(mentionQuery))
            }.take(5)
        }
    }

    val matchingTasks = remember(taskQuery, uiState.tasks, isTaskQuery) {
        if (!isTaskQuery) emptyList<TaskItem>()
        else {
            if (taskQuery.isBlank()) uiState.tasks.take(5)
            else uiState.tasks.filter {
                it.title.lowercase().contains(taskQuery) ||
                it.id.lowercase().contains(taskQuery)
            }.take(5)
        }
    }

    // Smart Polling: Starts polling when screen is active, cancels immediately when user leaves
    DisposableEffect(channelId) {
        viewModel.loadMessages(channelId)
        viewModel.startPolling(channelId)
        onDispose {
            viewModel.stopPolling()
        }
    }

    // Auto-scroll to bottom when messages update
    LaunchedEffect(uiState.messages.size) {
        if (uiState.messages.isNotEmpty()) {
            listState.animateScrollToItem(uiState.messages.size - 1)
        }
    }

    // Attachment Picker (All Files)
    val filePickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        uri?.let {
            viewModel.uploadAndSendAttachment(
                context = context,
                channelId = channelId,
                uri = it,
                caption = inputText
            )
            inputText = ""
        }
    }

    // Direct Image / Photo Gallery Picker
    val imagePickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        uri?.let {
            viewModel.uploadAndSendAttachment(
                context = context,
                channelId = channelId,
                uri = it,
                caption = inputText
            )
            inputText = ""
        }
    }

    val pinnedMessage = uiState.messages.lastOrNull { it.isPinned }

    Scaffold(
        topBar = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Slate900)
            ) {
                TopAppBar(
                    title = {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(CircleShape)
                                    .background(
                                        Brush.linearGradient(
                                            when (channelType) {
                                                "ANNOUNCEMENT" -> listOf(Amber500, Rose500)
                                                "DIRECT_MESSAGE" -> listOf(Indigo500, Cyan500)
                                                else -> listOf(Emerald500, Cyan500)
                                            }
                                        )
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                if (channelType == "ANNOUNCEMENT") {
                                    Icon(
                                        imageVector = Icons.Default.Campaign,
                                        contentDescription = null,
                                        tint = Color.White,
                                        modifier = Modifier.size(19.dp)
                                    )
                                } else if (channelType == "DIRECT_MESSAGE") {
                                    Text(
                                        text = channelName.take(1).uppercase(),
                                        style = MaterialTheme.typography.titleSmall.copy(
                                            color = Color.White,
                                            fontWeight = FontWeight.Bold
                                        )
                                    )
                                } else {
                                    Text(
                                        text = "#",
                                        style = MaterialTheme.typography.titleMedium.copy(
                                            color = Color.White,
                                            fontWeight = FontWeight.ExtraBold
                                        )
                                    )
                                }
                            }

                            Column(modifier = Modifier.weight(1f, fill = false)) {
                                Text(
                                    text = if (channelType != "DIRECT_MESSAGE" && !channelName.startsWith("#")) channelName else channelName,
                                    style = MaterialTheme.typography.titleMedium.copy(
                                        fontWeight = FontWeight.Bold,
                                        color = Slate50,
                                        fontSize = 16.sp
                                    ),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(6.dp)
                                            .clip(CircleShape)
                                            .background(Emerald400)
                                    )
                                    Text(
                                        text = when (channelType) {
                                            "ANNOUNCEMENT" -> "Official Broadcast • ${uiState.messages.size} updates"
                                            "DIRECT_MESSAGE" -> "Direct Message • Encrypted"
                                            else -> "${uiState.messages.size} messages"
                                        },
                                        style = MaterialTheme.typography.bodySmall.copy(
                                            color = Slate400,
                                            fontSize = 11.sp
                                        ),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    },
                    navigationIcon = {
                        IconButton(
                            onClick = onNavigateBack,
                            modifier = Modifier
                                .padding(start = 6.dp)
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(Slate800.copy(alpha = 0.7f))
                        ) {
                            Icon(
                                imageVector = Icons.Default.ArrowBack,
                                contentDescription = "Back",
                                tint = Slate200,
                                modifier = Modifier.size(19.dp)
                            )
                        }
                    },
                    actions = {
                        if (pinnedMessage != null) {
                            IconButton(
                                onClick = { showPinnedBanner = !showPinnedBanner },
                                modifier = Modifier
                                    .padding(end = 6.dp)
                                    .size(36.dp)
                                    .clip(CircleShape)
                                    .background(
                                        if (showPinnedBanner) Amber500.copy(alpha = 0.16f)
                                        else Slate800.copy(alpha = 0.6f)
                                    )
                            ) {
                                Icon(
                                    imageVector = Icons.Default.PushPin,
                                    contentDescription = "Pinned Message",
                                    tint = if (showPinnedBanner) Amber400 else Slate400,
                                    modifier = Modifier.size(17.dp)
                                )
                            }
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = Slate900,
                        titleContentColor = Slate50
                    )
                )
                HorizontalDivider(color = CardBorder, thickness = 1.dp)
            }
        },
        containerColor = Slate950
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            // Pinned Message Banner (if available & enabled)
            if (pinnedMessage != null && showPinnedBanner) {
                Surface(
                    color = Slate900,
                    shape = RoundedCornerShape(14.dp),
                    border = androidx.compose.foundation.BorderStroke(1.dp, Amber500.copy(alpha = 0.25f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 8.dp)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(Amber500.copy(alpha = 0.06f))
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .width(3.dp)
                                .height(30.dp)
                                .clip(RoundedCornerShape(2.dp))
                                .background(Amber400)
                        )
                        Icon(
                            imageVector = Icons.Default.PushPin,
                            contentDescription = null,
                            tint = Amber400,
                            modifier = Modifier.size(16.dp)
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "PINNED BY ${pinnedMessage.senderName.uppercase()}",
                                style = MaterialTheme.typography.labelSmall.copy(
                                    color = Amber400,
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    letterSpacing = 0.4.sp
                                )
                            )
                            Text(
                                text = pinnedMessage.content,
                                style = MaterialTheme.typography.bodySmall.copy(color = Slate200),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        IconButton(
                            onClick = { showPinnedBanner = false },
                            modifier = Modifier.size(24.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Close,
                                contentDescription = "Dismiss Banner",
                                tint = Slate400,
                                modifier = Modifier.size(15.dp)
                            )
                        }
                    }
                }
            }

            // Message Feed
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
            ) {
                if (uiState.isLoadingMessages && uiState.messages.isEmpty()) {
                    CircularProgressIndicator(
                        color = Emerald500,
                        modifier = Modifier.align(Alignment.Center)
                    )
                } else if (uiState.messages.isEmpty()) {
                    Box(
                        modifier = Modifier.fillMaxSize(),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier.padding(24.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(64.dp)
                                    .clip(CircleShape)
                                    .background(Emerald500.copy(alpha = 0.12f))
                                    .border(1.dp, Emerald500.copy(alpha = 0.25f), CircleShape),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Default.ChatBubbleOutline,
                                    contentDescription = null,
                                    tint = Emerald400,
                                    modifier = Modifier.size(28.dp)
                                )
                            }
                            Spacer(modifier = Modifier.height(14.dp))
                            Text(
                                text = "No messages yet",
                                style = MaterialTheme.typography.titleMedium.copy(
                                    color = Slate200,
                                    fontWeight = FontWeight.Bold
                                )
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "Start the conversation with your team!",
                                style = MaterialTheme.typography.bodySmall.copy(color = Slate400)
                            )
                        }
                    }
                } else {
                    LazyColumn(
                        state = listState,
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(horizontal = 12.dp),
                        contentPadding = PaddingValues(top = 12.dp, bottom = 12.dp)
                    ) {
                        itemsIndexed(uiState.messages, key = { _, item -> item.id }) { index, message ->
                            val myId = uiState.currentUserId.trim()
                            val empId = viewModel.getEmployeeId()?.trim() ?: ""
                            val empDbId = viewModel.getEmployeeDbId()?.trim() ?: ""
                            val myName = uiState.currentUserName.trim()

                            val isMeChecker: (CommunityMessage) -> Boolean = { msg ->
                                val sName = msg.senderName.trim()
                                (myId.isNotBlank() && msg.senderId == myId) ||
                                    (empId.isNotBlank() && msg.senderId == empId) ||
                                    (empDbId.isNotBlank() && msg.senderId == empDbId) ||
                                    (myName.isNotBlank() && myName != "Anonymous" && sName.equals(myName, ignoreCase = true)) ||
                                    (sName.equals("Me", ignoreCase = true) && (myName.isEmpty() || myName.equals("Me", ignoreCase = true)))
                            }

                            val isMe = isMeChecker(message)
                            val prevMessage = uiState.messages.getOrNull(index - 1)
                            val nextMessage = uiState.messages.getOrNull(index + 1)

                            val currentDateLabel = remember(message.createdAt) { formatDateHeader(message.createdAt) }
                            val prevDateLabel = remember(prevMessage?.createdAt) {
                                prevMessage?.let { formatDateHeader(it.createdAt) }
                            }
                            val nextDateLabel = remember(nextMessage?.createdAt) {
                                nextMessage?.let { formatDateHeader(it.createdAt) }
                            }

                            val showDateHeader = currentDateLabel != null && currentDateLabel != prevDateLabel
                            val isSameSenderAsPrev = prevMessage != null &&
                                !showDateHeader &&
                                prevMessage.senderId == message.senderId &&
                                isMeChecker(prevMessage) == isMe
                            val isSameSenderAsNext = nextMessage != null &&
                                currentDateLabel == nextDateLabel &&
                                nextMessage.senderId == message.senderId &&
                                isMeChecker(nextMessage) == isMe

                            if (showDateHeader && currentDateLabel != null) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 10.dp),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Surface(
                                        color = Slate900,
                                        shape = RoundedCornerShape(999.dp),
                                        border = androidx.compose.foundation.BorderStroke(1.dp, CardBorder)
                                    ) {
                                        Text(
                                            text = currentDateLabel,
                                            style = MaterialTheme.typography.labelSmall.copy(
                                                color = Slate400,
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.SemiBold
                                            ),
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                                        )
                                    }
                                }
                            } else if (index > 0) {
                                Spacer(modifier = Modifier.height(if (isSameSenderAsPrev) 3.dp else 12.dp))
                            }

                            MessageBubble(
                                message = message,
                                baseUrl = viewModel.baseUrl,
                                isMe = isMe,
                                showSenderHeader = !isSameSenderAsPrev,
                                showAvatar = !isSameSenderAsNext,
                                currentUserName = uiState.currentUserName,
                                directory = uiState.staffDirectory + uiState.memberDirectory,
                                onImageClick = { imgUrl -> fullscreenImageUrl = imgUrl },
                                onLongClick = { selectedMessageForMenu = message },
                                onReactionClick = { emoji ->
                                    viewModel.toggleReaction(message.id, emoji)
                                }
                            )
                        }
                    }
                }
            }

            // Uploading progress banner
            if (uiState.isUploading) {
                LinearProgressIndicator(
                    color = Emerald500,
                    trackColor = Slate800,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            // Reply Context Banner
            if (uiState.replyingTo != null) {
                Surface(
                    color = Slate900,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, CardBorder)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Reply,
                                contentDescription = null,
                                tint = Emerald400,
                                modifier = Modifier.size(16.dp)
                            )
                            Column {
                                Text(
                                    text = "Replying to ${uiState.replyingTo?.senderName}",
                                    style = MaterialTheme.typography.labelSmall.copy(
                                        color = Emerald400,
                                        fontWeight = FontWeight.Bold
                                    )
                                )
                                Text(
                                    text = uiState.replyingTo?.content ?: "",
                                    style = MaterialTheme.typography.bodySmall.copy(color = Slate300),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                        IconButton(
                            onClick = { viewModel.setReplyingTo(null) },
                            modifier = Modifier.size(24.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Close,
                                contentDescription = "Cancel reply",
                                tint = Slate400,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }
            }

            // @ Mention Autocomplete Popup
            if (matchingMembers.isNotEmpty()) {
                Surface(
                    color = Slate900,
                    shape = RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp),
                    border = androidx.compose.foundation.BorderStroke(1.dp, CardBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(vertical = 6.dp, horizontal = 10.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(bottom = 6.dp, start = 4.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.AlternateEmail,
                                contentDescription = null,
                                tint = Cyan400,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = "PING TEAM MEMBER",
                                style = MaterialTheme.typography.labelSmall.copy(
                                    color = Cyan400,
                                    fontWeight = FontWeight.Bold,
                                    letterSpacing = 0.5.sp
                                )
                            )
                        }
                        matchingMembers.forEach { person ->
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(8.dp))
                                    .clickable {
                                        val prefix = inputText.substring(0, inputText.length - lastWord.length)
                                        inputText = "$prefix@${person.name} "
                                    }
                                    .padding(horizontal = 8.dp, vertical = 6.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(28.dp)
                                        .clip(CircleShape)
                                        .background(Cyan500.copy(alpha = 0.2f)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = person.name.take(1).uppercase(),
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            color = Cyan400,
                                            fontWeight = FontWeight.Bold
                                        )
                                    )
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = person.name,
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            color = Slate50,
                                            fontWeight = FontWeight.SemiBold
                                        )
                                    )
                                    Text(
                                        text = "${person.role}${if (!person.department.isNullOrBlank()) " • ${person.department}" else ""}",
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            color = Slate400,
                                            fontSize = 11.sp
                                        )
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // # Task Mention Autocomplete Popup
            if (matchingTasks.isNotEmpty()) {
                Surface(
                    color = Slate900,
                    shape = RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp),
                    border = androidx.compose.foundation.BorderStroke(1.dp, CardBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(vertical = 6.dp, horizontal = 10.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(bottom = 6.dp, start = 4.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Assignment,
                                contentDescription = null,
                                tint = Amber400,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = "LINK TASK",
                                style = MaterialTheme.typography.labelSmall.copy(
                                    color = Amber400,
                                    fontWeight = FontWeight.Bold,
                                    letterSpacing = 0.5.sp
                                )
                            )
                        }
                        matchingTasks.forEach { task ->
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(8.dp))
                                    .clickable {
                                        val prefix = inputText.substring(0, inputText.length - lastWord.length)
                                        inputText = "$prefix#[Task: ${task.title}] "
                                    }
                                    .padding(horizontal = 8.dp, vertical = 6.dp)
                            ) {
                                Surface(
                                    color = Amber500.copy(alpha = 0.2f),
                                    shape = RoundedCornerShape(4.dp)
                                ) {
                                    Text(
                                        text = task.status.take(4).uppercase(),
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            color = Amber400,
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.Bold
                                        ),
                                        modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp)
                                    )
                                }
                                Text(
                                    text = task.title,
                                    style = MaterialTheme.typography.bodyMedium.copy(
                                        color = Slate100,
                                        fontWeight = FontWeight.Medium
                                    ),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }
            }

            // Input Bar
            Surface(
                color = Slate900,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    HorizontalDivider(color = CardBorder, thickness = 1.dp)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 10.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        // Image / Photo Gallery Button
                        IconButton(
                            onClick = { imagePickerLauncher.launch("image/*") },
                            modifier = Modifier
                                .size(36.dp)
                                .clip(CircleShape)
                                .background(Emerald500.copy(alpha = 0.12f))
                        ) {
                            Icon(
                                imageVector = Icons.Default.Image,
                                contentDescription = "Send Photo",
                                tint = Emerald400,
                                modifier = Modifier.size(18.dp)
                            )
                        }

                        // Attachment Button (Documents & Files)
                        IconButton(
                            onClick = { filePickerLauncher.launch("*/*") },
                            modifier = Modifier
                                .size(36.dp)
                                .clip(CircleShape)
                                .background(Slate800)
                        ) {
                            Icon(
                                imageVector = Icons.Default.AttachFile,
                                contentDescription = "Attach File",
                                tint = Slate300,
                                modifier = Modifier.size(18.dp)
                            )
                        }

                        // Pill Input Container with Quick @ and # Chips
                        OutlinedTextField(
                            value = inputText,
                            onValueChange = { inputText = it },
                            placeholder = {
                                Text(
                                    "Message #$channelName...",
                                    style = MaterialTheme.typography.bodyMedium.copy(
                                        color = Slate500,
                                        fontSize = 13.sp
                                    ),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            },
                            trailingIcon = {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(2.dp),
                                    modifier = Modifier.padding(end = 4.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(26.dp)
                                            .clip(CircleShape)
                                            .background(Cyan500.copy(alpha = 0.12f))
                                            .clickable {
                                                inputText = if (inputText.endsWith(" ") || inputText.isEmpty()) "${inputText}@" else "${inputText} @"
                                            },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = "@",
                                            style = MaterialTheme.typography.labelMedium.copy(
                                                color = Cyan400,
                                                fontWeight = FontWeight.Bold
                                            )
                                        )
                                    }
                                    Box(
                                        modifier = Modifier
                                            .size(26.dp)
                                            .clip(CircleShape)
                                            .background(Amber500.copy(alpha = 0.12f))
                                            .clickable {
                                                inputText = if (inputText.endsWith(" ") || inputText.isEmpty()) "${inputText}#" else "${inputText} #"
                                            },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = "#",
                                            style = MaterialTheme.typography.labelMedium.copy(
                                                color = Amber400,
                                                fontWeight = FontWeight.Bold
                                            )
                                        )
                                    }
                                }
                            },
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 44.dp, max = 120.dp),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedContainerColor = Slate950,
                                unfocusedContainerColor = Slate950,
                                focusedBorderColor = Emerald500,
                                unfocusedBorderColor = CardBorder,
                                focusedTextColor = Slate50,
                                unfocusedTextColor = Slate50
                            ),
                            shape = RoundedCornerShape(24.dp),
                            maxLines = 4
                        )

                        // Send Button
                        IconButton(
                            onClick = {
                                if (inputText.isNotBlank()) {
                                    viewModel.sendMessage(channelId, inputText)
                                    inputText = ""
                                }
                            },
                            enabled = inputText.isNotBlank() && !uiState.isSending,
                            modifier = Modifier
                                .size(42.dp)
                                .clip(CircleShape)
                                .background(
                                    if (inputText.isNotBlank()) {
                                        Brush.linearGradient(listOf(Emerald500, Cyan500))
                                    } else {
                                        Brush.linearGradient(listOf(Slate800, Slate800))
                                    }
                                )
                        ) {
                            if (uiState.isSending) {
                                CircularProgressIndicator(
                                    color = Color.White,
                                    strokeWidth = 2.dp,
                                    modifier = Modifier.size(18.dp)
                                )
                            } else {
                                Icon(
                                    imageVector = Icons.Default.Send,
                                    contentDescription = "Send",
                                    tint = if (inputText.isNotBlank()) Slate950 else Slate500,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // Long Press Action Dialog (Reply, Pin, Reactions)
    selectedMessageForMenu?.let { message ->
        val isPinned = message.isPinned
        AlertDialog(
            onDismissRequest = { selectedMessageForMenu = null },
            containerColor = Slate900,
            title = {
                Text(
                    "Message Options",
                    style = MaterialTheme.typography.titleMedium.copy(color = Slate50, fontWeight = FontWeight.Bold)
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    // Quick Emoji Reaction Row
                    Text("Add Reaction", style = MaterialTheme.typography.labelSmall.copy(color = Slate400))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        val emojis = listOf("👍", "❤️", "🎉", "🔥", "🚀", "💡", "✅")
                        emojis.forEach { emoji ->
                            Text(
                                text = emoji,
                                fontSize = 24.sp,
                                modifier = Modifier
                                    .clickable {
                                        viewModel.toggleReaction(message.id, emoji)
                                        selectedMessageForMenu = null
                                    }
                                    .padding(4.dp)
                            )
                        }
                    }

                    Divider(color = Slate800)

                    // Reply Action
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                viewModel.setReplyingTo(message)
                                selectedMessageForMenu = null
                            }
                            .padding(vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(Icons.Default.Reply, contentDescription = null, tint = Emerald400)
                        Text("Reply to message", color = Slate50)
                    }

                    // Pin / Unpin Action
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                viewModel.togglePin(message.id)
                                selectedMessageForMenu = null
                            }
                            .padding(vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(
                            Icons.Default.PushPin,
                            contentDescription = null,
                            tint = if (isPinned) Amber400 else Slate300
                        )
                        Text(if (isPinned) "Unpin message" else "Pin message to channel", color = Slate50)
                    }
                }
            },
            confirmButton = {},
            dismissButton = {
                TextButton(onClick = { selectedMessageForMenu = null }) {
                    Text("Close", color = Slate400)
                }
            }
        )
    }

    // Fullscreen Image Lightbox Viewer
    fullscreenImageUrl?.let { imgUrl ->
        FullscreenImageViewerDialog(
            imageUrl = imgUrl,
            onDismiss = { fullscreenImageUrl = null }
        )
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun MessageBubble(
    message: CommunityMessage,
    baseUrl: String = "",
    isMe: Boolean,
    showSenderHeader: Boolean = true,
    showAvatar: Boolean = true,
    currentUserName: String,
    directory: List<DirectoryPerson> = emptyList(),
    onImageClick: (String) -> Unit = {},
    onLongClick: () -> Unit,
    onReactionClick: (String) -> Unit
) {
    val formattedTime = remember(message.createdAt) { formatMessageTime(message.createdAt) }
    val myName = currentUserName.trim().lowercase()
    val isMentioned = !isMe && myName.isNotBlank() && (
        message.content.lowercase().contains("@$myName") ||
        message.content.lowercase().contains("@${myName.split(" ").first()}")
    )

    val matchedPerson = remember(message.senderId, directory) {
        directory.find { it.id == message.senderId }
    }
    val rawSender = message.senderName.trim()
    val cleanSenderName = when {
        rawSender.isNotBlank() && !rawSender.startsWith("cm") && !rawSender.contains("-") -> rawSender
        matchedPerson != null -> matchedPerson.name
        else -> rawSender.ifBlank { "Team Member" }
    }
    val isOwner = message.senderType == "ADMIN" || message.senderRole.contains("Owner", ignoreCase = true)
    val badgeRole = if (isOwner) "Owner" else message.senderRole

    val bubbleShape = RoundedCornerShape(
        topStart = if (!isMe && !showSenderHeader) 6.dp else 18.dp,
        topEnd = if (isMe && !showSenderHeader) 6.dp else 18.dp,
        bottomStart = if (isMe) 18.dp else if (showAvatar) 4.dp else 6.dp,
        bottomEnd = if (isMe) if (showAvatar) 4.dp else 6.dp else 18.dp
    )

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = if (isMe) Arrangement.End else Arrangement.Start,
        verticalAlignment = Alignment.Bottom
    ) {
        // Sender Avatar (only on last message of a group from other person)
        if (!isMe) {
            if (showAvatar) {
                val resolvedSenderAvatar = MediaUtils.resolveMediaUrl(message.senderAvatar, baseUrl)
                Box(
                    modifier = Modifier
                        .size(34.dp)
                        .clip(CircleShape)
                        .background(
                            Brush.linearGradient(
                                when {
                                    isOwner -> listOf(Rose500, Amber500)
                                    message.senderType == "STAFF" -> listOf(Emerald500, Cyan500)
                                    else -> listOf(Indigo500, Purple500)
                                }
                            )
                        )
                        .border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    if (!resolvedSenderAvatar.isNullOrBlank()) {
                        AsyncImage(
                            model = resolvedSenderAvatar,
                            contentDescription = cleanSenderName,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(34.dp)
                                .clip(CircleShape)
                        )
                    } else {
                        Text(
                            text = cleanSenderName.take(2).uppercase(),
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                        )
                    }
                }
            } else {
                Spacer(modifier = Modifier.width(34.dp))
            }
            Spacer(modifier = Modifier.width(8.dp))
        }

        // Bubble Content Column
        Column(
            modifier = Modifier.widthIn(max = 285.dp),
            horizontalAlignment = if (isMe) Alignment.End else Alignment.Start
        ) {
            // Sender Name and Badge (only on first message in a group)
            if (!isMe && showSenderHeader) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                    modifier = Modifier.padding(bottom = 3.dp, start = 4.dp)
                ) {
                    Text(
                        text = cleanSenderName,
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontWeight = FontWeight.Bold,
                            color = Slate200
                        )
                    )
                    Surface(
                        color = when {
                            isOwner -> Rose500.copy(alpha = 0.18f)
                            message.senderType == "STAFF" -> Emerald500.copy(alpha = 0.18f)
                            else -> Slate700
                        },
                        shape = RoundedCornerShape(6.dp)
                    ) {
                        Text(
                            text = badgeRole,
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontSize = 9.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = when {
                                    isOwner -> Rose400
                                    message.senderType == "STAFF" -> Emerald400
                                    else -> Slate300
                                }
                            ),
                            modifier = Modifier.padding(horizontal = 5.dp, vertical = 1.dp)
                        )
                    }
                }
            }

            // Bubble Card
            Box(
                modifier = Modifier
                    .clip(bubbleShape)
                    .background(
                        if (isMe) {
                            Brush.linearGradient(listOf(Emerald600, Emerald700))
                        } else {
                            Brush.linearGradient(listOf(Slate800, Slate900))
                        }
                    )
                    .border(
                        if (isMentioned) 1.5.dp else 1.dp,
                        when {
                            isMentioned -> Cyan400
                            isMe -> Emerald400.copy(alpha = 0.25f)
                            else -> CardBorder
                        },
                        bubbleShape
                    )
                    .combinedClickable(
                        onClick = {},
                        onLongClick = onLongClick
                    )
                    .padding(horizontal = 12.dp, vertical = 9.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    // Pinged You Indicator
                    if (isMentioned) {
                        Surface(
                            color = Cyan500.copy(alpha = 0.15f),
                            shape = RoundedCornerShape(6.dp),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Cyan400.copy(alpha = 0.4f)),
                            modifier = Modifier.padding(bottom = 2.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.NotificationsActive,
                                    contentDescription = null,
                                    tint = Cyan400,
                                    modifier = Modifier.size(11.dp)
                                )
                                Text(
                                    text = "PINGED YOU",
                                    style = MaterialTheme.typography.labelSmall.copy(
                                        color = Cyan400,
                                        fontSize = 9.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                )
                            }
                        }
                    }

                    // Quoted Reply (if replying)
                    if (message.replyTo != null) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (isMe) Emerald800.copy(alpha = 0.65f) else Slate950.copy(alpha = 0.6f))
                                .padding(horizontal = 8.dp, vertical = 6.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .width(3.dp)
                                    .height(28.dp)
                                    .clip(RoundedCornerShape(2.dp))
                                    .background(if (isMe) Color.White.copy(alpha = 0.85f) else Emerald400)
                            )
                            Column {
                                Text(
                                    text = message.replyTo.senderName,
                                    style = MaterialTheme.typography.labelSmall.copy(
                                        color = if (isMe) Slate100 else Emerald400,
                                        fontWeight = FontWeight.Bold
                                    )
                                )
                                Text(
                                    text = message.replyTo.content,
                                    style = MaterialTheme.typography.bodySmall.copy(
                                        color = if (isMe) Slate200 else Slate400
                                    ),
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }

                    // Attachments Preview
                    message.attachments.forEach { attachment ->
                        AttachmentItemPreview(
                            attachment = attachment,
                            baseUrl = baseUrl,
                            isMe = isMe,
                            onImageClick = onImageClick
                        )
                    }

                    // Message Text with Highlighted @Mentions and #Tasks
                    if (message.content.isNotBlank()) {
                        Text(
                            text = buildFormattedMessageContent(message.content, isMe),
                            style = MaterialTheme.typography.bodyMedium.copy(
                                color = if (isMe) Color.White else Slate100,
                                fontSize = 14.sp,
                                lineHeight = 20.sp
                            )
                        )
                    }

                    // Pinned Indicator, Timestamp & Read Check
                    Row(
                        modifier = Modifier.align(Alignment.End),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        if (message.isPinned) {
                            Icon(
                                imageVector = Icons.Default.PushPin,
                                contentDescription = "Pinned",
                                tint = if (isMe) Slate200 else Amber400,
                                modifier = Modifier.size(11.dp)
                            )
                        }
                        if (formattedTime.isNotBlank()) {
                            Text(
                                text = formattedTime,
                                style = MaterialTheme.typography.labelSmall.copy(
                                    color = if (isMe) Color.White.copy(alpha = 0.78f) else Slate400,
                                    fontSize = 10.sp
                                )
                            )
                        }
                        if (isMe) {
                            Icon(
                                imageVector = Icons.Default.DoneAll,
                                contentDescription = "Sent",
                                tint = Color.White.copy(alpha = 0.85f),
                                modifier = Modifier.size(13.dp)
                            )
                        }
                    }
                }
            }

            // Reactions Pills
            if (message.reactions.isNotEmpty()) {
                val grouped = message.reactions.groupBy { it.emoji }
                Row(
                    modifier = Modifier
                        .padding(top = 4.dp)
                        .padding(horizontal = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    grouped.forEach { (emoji, list) ->
                        Surface(
                            color = Slate800,
                            shape = RoundedCornerShape(12.dp),
                            border = androidx.compose.foundation.BorderStroke(1.dp, CardBorder),
                            modifier = Modifier.clickable { onReactionClick(emoji) }
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(3.dp),
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            ) {
                                Text(emoji, fontSize = 11.sp)
                                Text(
                                    text = "${list.size}",
                                    style = MaterialTheme.typography.labelSmall.copy(
                                        color = Slate300,
                                        fontSize = 10.sp
                                    )
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun AttachmentItemPreview(
    attachment: CommunityAttachment,
    baseUrl: String = "",
    isMe: Boolean,
    onImageClick: (String) -> Unit = {}
) {
    val isImage = MediaUtils.isImageAttachment(attachment)
    val resolvedUrl = MediaUtils.resolveMediaUrl(attachment.fileUrl, baseUrl) ?: attachment.fileUrl

    if (isImage) {
        var isImageLoading by remember { mutableStateOf(true) }
        var isImageError by remember { mutableStateOf(false) }

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 120.dp, max = 220.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(if (isMe) Emerald800.copy(alpha = 0.5f) else Slate800)
                .border(
                    1.dp,
                    if (isMe) Emerald400.copy(alpha = 0.3f) else Slate700,
                    RoundedCornerShape(8.dp)
                )
                .clickable { onImageClick(resolvedUrl) },
            contentAlignment = Alignment.Center
        ) {
            if (isImageLoading && !isImageError) {
                CircularProgressIndicator(
                    color = if (isMe) Slate100 else Emerald400,
                    strokeWidth = 2.dp,
                    modifier = Modifier.size(24.dp)
                )
            }

            AsyncImage(
                model = resolvedUrl,
                contentDescription = attachment.fileName,
                contentScale = ContentScale.Crop,
                onLoading = { isImageLoading = true; isImageError = false },
                onSuccess = { isImageLoading = false; isImageError = false },
                onError = { isImageLoading = false; isImageError = true },
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 120.dp, max = 220.dp)
            )

            if (isImageError) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                    modifier = Modifier.padding(12.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.BrokenImage,
                        contentDescription = "Image failed to load",
                        tint = Slate400,
                        modifier = Modifier.size(32.dp)
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = attachment.fileName,
                        style = MaterialTheme.typography.labelSmall.copy(color = Slate300),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    } else {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(8.dp))
                .background(if (isMe) Emerald700 else Slate800)
                .padding(8.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.InsertDriveFile,
                    contentDescription = null,
                    tint = if (isMe) Color.White else Emerald400,
                    modifier = Modifier.size(24.dp)
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = attachment.fileName,
                        style = MaterialTheme.typography.labelMedium.copy(
                            color = Color.White,
                            fontWeight = FontWeight.Bold
                        ),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = "${attachment.fileSize / 1024} KB",
                        style = MaterialTheme.typography.bodySmall.copy(
                            color = if (isMe) Slate200 else Slate400,
                            fontSize = 11.sp
                        )
                    )
                }
            }
        }
    }
}

@Composable
fun FullscreenImageViewerDialog(
    imageUrl: String,
    onDismiss: () -> Unit
) {
    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.95f))
        ) {
            AsyncImage(
                model = imageUrl,
                contentDescription = "Full Image View",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp)
            )

            IconButton(
                onClick = onDismiss,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(top = 48.dp, end = 16.dp)
                    .background(Slate800.copy(alpha = 0.8f), CircleShape)
            ) {
                Icon(
                    imageVector = Icons.Default.Close,
                    contentDescription = "Close",
                    tint = Color.White
                )
            }
        }
    }
}

/**
 * Format chat message text highlighting @mentions (Cyan) and #task references (Amber)
 */
fun buildFormattedMessageContent(
    content: String,
    isMe: Boolean
): AnnotatedString {
    return buildAnnotatedString {
        val regex = Regex("""(@[a-zA-Z0-9_.\-]+(?:\s[a-zA-Z0-9_.\-]+)?|#\[Task:[^\]]+\]|#\w+)""")
        var lastIdx = 0

        regex.findAll(content).forEach { matchResult ->
            val range = matchResult.range
            if (range.first > lastIdx) {
                append(content.substring(lastIdx, range.first))
            }

            val token = matchResult.value
            if (token.startsWith("@")) {
                withStyle(
                    SpanStyle(
                        color = if (isMe) Slate950 else Cyan400,
                        background = if (isMe) Slate100.copy(alpha = 0.85f) else Cyan500.copy(alpha = 0.2f),
                        fontWeight = FontWeight.Bold
                    )
                ) {
                    append(token)
                }
            } else if (token.startsWith("#")) {
                withStyle(
                    SpanStyle(
                        color = if (isMe) Amber400 else Amber400,
                        background = Amber500.copy(alpha = 0.2f),
                        fontWeight = FontWeight.Bold
                    )
                ) {
                    append(token)
                }
            } else {
                append(token)
            }
            lastIdx = range.last + 1
        }

        if (lastIdx < content.length) {
            append(content.substring(lastIdx))
        }
    }
}

private fun formatMessageTime(isoDate: String): String {
    return try {
        val instant = Instant.parse(isoDate)
        val localTime = instant.atZone(ZoneId.systemDefault()).toLocalTime()
        localTime.format(DateTimeFormatter.ofPattern("h:mm a", Locale.getDefault()))
    } catch (_: Exception) {
        ""
    }
}

private fun formatDateHeader(isoDate: String): String? {
    return try {
        val instant = Instant.parse(isoDate)
        val date = instant.atZone(ZoneId.systemDefault()).toLocalDate()
        val today = LocalDate.now()
        when (date) {
            today -> "Today"
            today.minusDays(1) -> "Yesterday"
            else -> date.format(DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.getDefault()))
        }
    } catch (_: Exception) {
        null
    }
}
