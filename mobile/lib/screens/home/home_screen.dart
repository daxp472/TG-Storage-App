import 'package:flutter/material.dart';
import 'package:flutter_staggered_grid_view/flutter_staggered_grid_view.dart';
import 'package:provider/provider.dart';

import '../../providers/auth_provider.dart';
import '../../providers/file_provider.dart';
import '../../widgets/app_bottom_nav.dart';
import '../../widgets/file_card.dart';
import '../login/login_screen.dart';
import '../file_detail/file_detail_screen.dart';
import '../upload/upload_screen.dart';
import '../search/search_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  String _filter = 'all';
  bool _loaded = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_loaded) {
      _loaded = true;
      final fileProvider = context.read<FileProvider>();
      WidgetsBinding.instance.addPostFrameCallback((_) {
        fileProvider.loadFiles(filter: _filter);
      });
    }
  }

  Future<void> _refresh() => context.read<FileProvider>().loadFiles(filter: _filter);

  void _navigateTo(int index) {
    if (index == 0) return;
    if (index == 1) {
      Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const UploadScreen()));
      return;
    }
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const SearchScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final fileProvider = context.watch<FileProvider>();
    final files = fileProvider.files;
    final isWide = MediaQuery.of(context).size.width > 700;
    final crossAxisCount = isWide ? 3 : 2;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Home'),
        actions: [
          IconButton(
            onPressed: () async {
              final navigator = Navigator.of(context);
              await context.read<AuthProvider>().logout();
              if (!mounted) return;
              navigator.pushAndRemoveUntil(
                MaterialPageRoute(builder: (_) => const LoginScreen()),
                (route) => false,
              );
            },
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
      ),
      bottomNavigationBar: AppBottomNav(currentIndex: 0, onTap: _navigateTo),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          children: [
            const Text(
              'Browse your stored files',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: Colors.white),
            ),
            const SizedBox(height: 16),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: ['all', 'photo', 'video', 'document']
                    .map(
                      (value) => Padding(
                        padding: const EdgeInsets.only(right: 10),
                        child: ChoiceChip(
                          label: Text(value == 'all' ? 'All' : value == 'photo' ? 'Photos' : value == 'video' ? 'Videos' : 'Documents'),
                          selected: _filter == value,
                          onSelected: (_) {
                            setState(() => _filter = value);
                            context.read<FileProvider>().loadFiles(filter: value);
                          },
                        ),
                      ),
                    )
                    .toList(),
              ),
            ),
            const SizedBox(height: 18),
            if (fileProvider.isLoading)
              MasonryGridView.count(
                crossAxisCount: crossAxisCount,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                itemCount: 6,
                itemBuilder: (context, index) => Container(
                  height: index.isEven ? 260 : 320,
                  decoration: BoxDecoration(
                    color: const Color(0xFF111827),
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: const Color(0xFF243044)),
                  ),
                ),
              )
            else if (fileProvider.error != null)
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: const Color(0xFF3F1F25),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: const Color(0xFF7F1D1D)),
                ),
                child: Text(fileProvider.error!, style: const TextStyle(color: Colors.white)),
              )
            else if (files.isEmpty)
              Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: const Color(0xFF111827),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: const Color(0xFF243044)),
                ),
                child: const Text('No files found.', style: TextStyle(color: Colors.white70)),
              )
            else
              MasonryGridView.count(
                crossAxisCount: crossAxisCount,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                itemCount: files.length,
                itemBuilder: (context, index) {
                  final file = files[index];
                  return FileCard(
                    file: file,
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => FileDetailScreen(fileId: file.id)),
                      );
                    },
                  );
                },
              ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton(
        backgroundColor: const Color(0xFF2563EB),
        onPressed: () {
          Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const UploadScreen()));
        },
        child: const Icon(Icons.add_rounded),
      ),
    );
  }
}
