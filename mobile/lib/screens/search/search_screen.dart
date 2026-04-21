import 'dart:async';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../models/file_model.dart';
import '../../providers/file_provider.dart';
import '../../services/api_service.dart';
import '../../utils/formatters.dart';
import '../../widgets/app_bottom_nav.dart';
import '../file_detail/file_detail_screen.dart';
import '../home/home_screen.dart';
import '../upload/upload_screen.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _controller = TextEditingController();
  Timer? _debounce;
  bool _initialized = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_initialized) {
      _initialized = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          context.read<FileProvider>().loadFiles();
        }
      });
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    _debounce?.cancel();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 350), () {
      if (!mounted) return;
      context.read<FileProvider>().searchFiles(value.trim());
    });
  }

  void _navigateTo(int index) {
    if (index == 2) return;
    if (index == 0) {
      Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const HomeScreen()));
      return;
    }
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const UploadScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<FileProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Search')),
      bottomNavigationBar: AppBottomNav(currentIndex: 2, onTap: _navigateTo),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            controller: _controller,
            onChanged: _onSearchChanged,
            decoration: const InputDecoration(
              hintText: 'Search by name or tag',
              prefixIcon: Icon(Icons.search_rounded),
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 16),
          if (provider.isLoading)
            const Center(child: Padding(padding: EdgeInsets.all(24), child: CircularProgressIndicator()))
          else if (provider.error != null)
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFF3F1F25),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFF7F1D1D)),
              ),
              child: Text(provider.error!, style: const TextStyle(color: Colors.white)),
            )
          else if (provider.files.isEmpty)
            const Padding(
              padding: EdgeInsets.all(24),
              child: Center(child: Text('No results', style: TextStyle(color: Colors.white60))),
            )
          else
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: provider.files.length,
              separatorBuilder: (context, index) => const SizedBox(height: 12),
              itemBuilder: (context, index) => _SearchTile(file: provider.files[index]),
            ),
        ],
      ),
    );
  }
}

class _SearchTile extends StatelessWidget {
  final FileModel file;

  const _SearchTile({required this.file});

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<FileDetailResult>(
      future: ApiService.instance.getFileById(file.id),
      builder: (context, snapshot) {
        final downloadUrl = snapshot.data?.downloadUrl;
        return Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: () {
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => FileDetailScreen(fileId: file.id)));
            },
            borderRadius: BorderRadius.circular(20),
            child: Container(
              decoration: BoxDecoration(
                color: const Color(0xFF111827),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: const Color(0xFF243044)),
              ),
              child: ListTile(
                contentPadding: const EdgeInsets.all(12),
                leading: SizedBox(
                  width: 64,
                  height: 64,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: _leadingWidget(downloadUrl),
                  ),
                ),
                title: Text(file.originalName, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                subtitle: Text('${file.type} · ${formatBytes(file.size)} · ${formatDate(file.createdAt)}', style: const TextStyle(color: Colors.white60)),
                trailing: const Icon(Icons.chevron_right_rounded, color: Colors.white54),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _leadingWidget(String? downloadUrl) {
    if (downloadUrl == null || downloadUrl.isEmpty) {
      return Container(color: const Color(0xFF0F172A), child: const Icon(Icons.insert_drive_file_rounded, color: Colors.white54));
    }

    if (file.type == 'photo') {
      return CachedNetworkImage(
        imageUrl: downloadUrl,
        fit: BoxFit.cover,
        placeholder: (context, _) => Container(color: const Color(0xFF0F172A)),
        errorWidget: (context, error, stackTrace) => Container(color: const Color(0xFF0F172A), child: const Icon(Icons.image_rounded, color: Colors.white54)),
      );
    }

    if (file.type == 'video') {
      return Stack(
        fit: StackFit.expand,
        children: [
          Container(color: const Color(0xFF0F172A)),
          const Center(child: Icon(Icons.play_circle_fill_rounded, color: Colors.white, size: 28)),
        ],
      );
    }

    return Container(color: const Color(0xFF0F172A), child: const Icon(Icons.description_rounded, color: Colors.white54));
  }
}
