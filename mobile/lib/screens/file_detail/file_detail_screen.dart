import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../providers/file_provider.dart';
import '../../services/api_service.dart';
import '../../utils/formatters.dart';
import '../../widgets/video_player_widget.dart';

class FileDetailScreen extends StatefulWidget {
  final String fileId;

  const FileDetailScreen({super.key, required this.fileId});

  @override
  State<FileDetailScreen> createState() => _FileDetailScreenState();
}

class _FileDetailScreenState extends State<FileDetailScreen> {
  late final Future<FileDetailResult> _future = ApiService.instance.getFileById(widget.fileId);
  bool _isDeleting = false;

  Future<void> _openDownload(String url) async {
    final messenger = ScaffoldMessenger.of(context);
    final uri = Uri.parse(url);
    if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
      if (mounted) {
        messenger.showSnackBar(const SnackBar(content: Text('Could not open download link')));
      }
    }
  }

  Future<void> _deleteFile() async {
    final navigator = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final fileProvider = context.read<FileProvider>();
    setState(() => _isDeleting = true);
    try {
      await ApiService.instance.deleteFile(widget.fileId);
      await fileProvider.refresh();
      if (!mounted) return;
      navigator.pop();
      messenger.showSnackBar(const SnackBar(content: Text('File deleted')));
    } catch (error) {
      if (mounted) {
        messenger.showSnackBar(const SnackBar(content: Text('Delete failed')));
      }
    } finally {
      if (mounted) {
        setState(() => _isDeleting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('File detail')),
      body: FutureBuilder<FileDetailResult>(
        future: _future,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (!snapshot.hasData) {
            return const Center(child: Text('File not found'));
          }

          final file = snapshot.data!.file;
          final downloadUrl = snapshot.data!.downloadUrl;

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              if (file.type == 'photo')
                InteractiveViewer(
                  minScale: 0.8,
                  maxScale: 3,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(24),
                    child: CachedNetworkImage(
                      imageUrl: downloadUrl,
                      fit: BoxFit.contain,
                      placeholder: (context, _) => Container(height: 300, color: const Color(0xFF111827)),
                      errorWidget: (context, error, stackTrace) => Container(height: 300, color: const Color(0xFF111827), child: const Icon(Icons.image_rounded, color: Colors.white54, size: 56)),
                    ),
                  ),
                )
              else if (file.type == 'video')
                VideoPlayerWidget(url: downloadUrl)
              else
                Container(
                  height: 260,
                  decoration: BoxDecoration(
                    color: const Color(0xFF111827),
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: const Color(0xFF243044)),
                  ),
                  child: const Center(child: Icon(Icons.description_rounded, color: Colors.white54, size: 64)),
                ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFF111827),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: const Color(0xFF243044)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(file.originalName, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: Colors.white)),
                    const SizedBox(height: 8),
                    Text('Size: ${formatBytes(file.size)}', style: const TextStyle(color: Colors.white60)),
                    Text('Type: ${file.type}', style: const TextStyle(color: Colors.white60)),
                    Text('Uploaded: ${formatDate(file.createdAt)}', style: const TextStyle(color: Colors.white60)),
                    const SizedBox(height: 12),
                    Text(file.description.isEmpty ? 'No description' : file.description, style: const TextStyle(color: Colors.white)),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: file.tags.isEmpty
                          ? [const Chip(label: Text('No tags'))]
                          : file.tags.map((tag) => Chip(label: Text(tag))).toList(),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () => _openDownload(downloadUrl),
                            icon: const Icon(Icons.download_rounded),
                            label: const Text('Download'),
                            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF2563EB)),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: _isDeleting
                                ? null
                                : () async {
                                    final confirmed = await showDialog<bool>(
                                      context: context,
                                      builder: (context) => AlertDialog(
                                        backgroundColor: const Color(0xFF111827),
                                        title: const Text('Delete file?'),
                                        content: const Text('This removes only the MongoDB record.'),
                                        actions: [
                                          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
                                          TextButton(onPressed: () => Navigator.pop(context, true), child: const Text('Delete')),
                                        ],
                                      ),
                                    );
                                    if (confirmed == true) {
                                      await _deleteFile();
                                    }
                                  },
                            icon: const Icon(Icons.delete_rounded),
                            label: Text(_isDeleting ? 'Deleting...' : 'Delete'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
