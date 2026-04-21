import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import '../models/file_model.dart';
import '../services/api_service.dart';

class FileCard extends StatefulWidget {
  final FileModel file;
  final VoidCallback onTap;

  const FileCard({super.key, required this.file, required this.onTap});

  @override
  State<FileCard> createState() => _FileCardState();
}

class _FileCardState extends State<FileCard> {
  late final Future<FileDetailResult> _detailFuture = ApiService.instance.getFileById(widget.file.id);

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<FileDetailResult>(
      future: _detailFuture,
      builder: (context, snapshot) {
        final downloadUrl = snapshot.data?.downloadUrl;
        final isVideo = widget.file.type == 'video';

        Widget media;
        if (snapshot.connectionState == ConnectionState.waiting) {
          media = Container(
            color: const Color(0xFF111827),
            child: const Center(child: CircularProgressIndicator(strokeWidth: 2)),
          );
        } else if (widget.file.type == 'photo' && downloadUrl != null && downloadUrl.isNotEmpty) {
          media = CachedNetworkImage(
            imageUrl: downloadUrl,
            fit: BoxFit.cover,
            placeholder: (context, _) => Container(color: const Color(0xFF111827)),
            errorWidget: (context, error, stackTrace) => _fallbackMedia(),
          );
        } else {
          media = _fallbackMedia();
        }

        return Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: widget.onTap,
            borderRadius: BorderRadius.circular(24),
            child: Container(
              decoration: BoxDecoration(
                color: const Color(0xFF111827),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFF243044)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
                    child: AspectRatio(
                      aspectRatio: 1,
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          media,
                          if (isVideo)
                            Container(
                              color: Colors.black.withValues(alpha: 0.22),
                              child: const Center(
                                child: Icon(Icons.play_circle_fill_rounded, size: 58, color: Colors.white),
                              ),
                            ),
                          Positioned(
                            top: 12,
                            left: 12,
                            child: _Badge(text: widget.file.type),
                          ),
                        ],
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.file.originalName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.white),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          _formatDate(widget.file.createdAt),
                          style: const TextStyle(fontSize: 12, color: Colors.white60),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          _formatBytes(widget.file.size),
                          style: const TextStyle(fontSize: 12, color: Colors.white54),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _fallbackMedia() {
    return Container(
      color: const Color(0xFF0F172A),
      child: Center(
        child: Icon(
          widget.file.type == 'document' ? Icons.description_rounded : Icons.image_rounded,
          size: 54,
          color: Colors.blue.shade300,
        ),
      ),
    );
  }

  String _formatBytes(int bytes) {
    if (bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    var value = bytes.toDouble();
    var unitIndex = 0;
    while (value >= 1024 && unitIndex < units.length - 1) {
      value /= 1024;
      unitIndex++;
    }
    return '${value.toStringAsFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}';
  }

  String _formatDate(DateTime? date) {
    if (date == null) return 'Unknown date';
    final local = date.toLocal();
    return '${_month(local.month)} ${local.day}, ${local.year}';
  }

  String _month(int month) {
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return names[month - 1];
  }
}

class _Badge extends StatelessWidget {
  final String text;

  const _Badge({required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: Colors.white.withValues(alpha: 0.12)),
      ),
      child: Text(
        text.toUpperCase(),
        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 0.6, color: Colors.white),
      ),
    );
  }
}
